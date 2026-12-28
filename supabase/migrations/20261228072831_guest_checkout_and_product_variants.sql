-- Allow guest orders
ALTER TABLE public.orders
  ALTER COLUMN user_id DROP NOT NULL;

-- COD only
ALTER TABLE public.orders
  ALTER COLUMN payment_method SET DEFAULT 'cod';

-- Ensure existing and new orders use valid payment method
ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_method_cod_only
  CHECK (payment_method = 'cod');

  -- PRODUCT VARIANTS
CREATE TABLE public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_slug text NOT NULL
    REFERENCES public.products(slug) ON DELETE CASCADE,
  label text NOT NULL,
  price integer NOT NULL CHECK (price >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_slug, label)
);

CREATE INDEX product_variants_product_slug_idx
  ON public.product_variants(product_slug);

GRANT INSERT, UPDATE, DELETE ON public.product_variants TO authenticated;
GRANT SELECT ON public.product_variants TO anon, authenticated;
GRANT ALL ON public.product_variants TO service_role;

ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anon can view active variants"
  ON public.product_variants
  FOR SELECT TO anon
  USING (
    is_active AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.slug = product_slug AND p.is_active = true
    )
  );

CREATE POLICY "Users can view active variants"
  ON public.product_variants
  FOR SELECT TO authenticated
  USING (
    (is_active AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.slug = product_slug AND p.is_active = true
    ))
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Admins manage variants"
  ON public.product_variants
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER product_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

  -- SYNC CURRENT ACTIVE CATALOG PRODUCTS
INSERT INTO public.products (
  slug, name, category, price, mrp, stock, is_active
)
VALUES
  ('devgad-alphonso-mango-dozen', 'Devgad Alphonso Mango', 'devgad-mangoes', 2150, 2600, 24, true),
  ('premium-devgad-hapus', 'Premium Devgad Hapus', 'devgad-mangoes', 2750, 3200, 12, true),
  ('alphonso-family-box', 'Alphonso Mango Family Box', 'devgad-mangoes', 3950, 4600, 8, true),
  ('kokum-syrup', 'Kokum Syrup', 'kokum', 390, 450, 40, true),
  ('kokum-agal', 'Kokum Agal', 'kokum', 260, 300, 33, true),
  ('devgad-cashews', 'Devgad Cashews (W240)', 'dry-fruits', 890, 1050, 60, true),
  ('authentic-mango-pickle', 'Authentic Mango Pickle', 'pickles', 320, 380, 27, true),
  ('kokani-masala', 'Kokani Masala', 'masalas', 290, 340, 0, true),
  ('aamras', 'Devgad Alphonso Aamras', 'snacks', 250, 300, 18, true),
  ('jackfruit-chips', 'Jackfruit Chips', 'snacks', 190, 230, 22, true)
ON CONFLICT (slug)
DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  price = EXCLUDED.price,
  mrp = EXCLUDED.mrp,
  is_active = EXCLUDED.is_active;
  -- SYNC PRODUCT VARIANTS
INSERT INTO public.product_variants (
  product_slug, label, price, is_active
)
VALUES
  ('devgad-alphonso-mango-dozen', '6 pcs', 1150, true),
  ('devgad-alphonso-mango-dozen', '12 pcs', 2150, true),
  ('devgad-alphonso-mango-dozen', '24 pcs', 4100, true),

  ('premium-devgad-hapus', '6 pcs', 1450, true),
  ('premium-devgad-hapus', '12 pcs', 2750, true),

  ('alphonso-family-box', '24 pcs', 3950, true),

  ('kokum-syrup', '375 ml', 220, true),
  ('kokum-syrup', '750 ml', 390, true),

  ('kokum-agal', '500 ml', 260, true),

  ('devgad-cashews', '250 g', 480, true),
  ('devgad-cashews', '500 g', 890, true),
  ('devgad-cashews', '1 kg', 1720, true),

  ('authentic-mango-pickle', '400 g', 320, true),
  ('kokani-masala', '250 g', 290, true),
  ('aamras', '300 g', 250, true),
  ('jackfruit-chips', '200 g', 190, true)

ON CONFLICT (product_slug, label)
DO UPDATE SET
  price = EXCLUDED.price,
  is_active = EXCLUDED.is_active;
  -- SECURE ORDER CREATION
CREATE OR REPLACE FUNCTION public.create_secure_order(
  p_user_id uuid,
  p_customer jsonb,
  p_delivery_method text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item jsonb;
  v_qty integer;
  v_item_count integer;
  v_valid_count integer;
  v_order_id uuid;
  v_order_number text;
  v_subtotal integer;
  v_shipping integer;
  v_total integer;
BEGIN
  -- Validate customer object and items array
  IF p_customer IS NULL
     OR jsonb_typeof(p_customer) <> 'object' THEN
    RAISE EXCEPTION 'Invalid customer details';
  END IF;

  IF p_items IS NULL
     OR jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'Invalid order items';
  END IF;

  v_item_count := jsonb_array_length(p_items);

  IF v_item_count < 1 OR v_item_count > 30 THEN
    RAISE EXCEPTION 'Order must contain 1 to 30 items';
  END IF;

  -- Validate customer fields
  IF length(trim(coalesce(p_customer->>'fullName', ''))) NOT BETWEEN 2 AND 120
     OR length(trim(coalesce(p_customer->>'email', ''))) NOT BETWEEN 5 AND 160
     OR (p_customer->>'email') !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
     OR length(trim(coalesce(p_customer->>'phone', ''))) NOT BETWEEN 6 AND 20
     OR (p_customer->>'phone') !~ '^[0-9+() -]+$'
     OR length(trim(coalesce(p_customer->>'address1', ''))) NOT BETWEEN 3 AND 200
     OR length(trim(coalesce(p_customer->>'city', ''))) NOT BETWEEN 2 AND 80
     OR length(trim(coalesce(p_customer->>'state', ''))) NOT BETWEEN 2 AND 80
     OR trim(COALESCE(p_customer->>'pincode', '')) !~ '^[0-9]{4,10}$'
     OR length(coalesce(p_customer->>'address2', '')) > 200 THEN
    RAISE EXCEPTION 'Invalid customer details';
  END IF;

  -- COD only and supported delivery methods
  IF COALESCE(p_delivery_method, '') NOT IN ('standard', 'express') THEN
    RAISE EXCEPTION 'Invalid delivery method';
  END IF;

  -- Validate every item before casting quantity
  FOR v_item IN
    SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    IF jsonb_typeof(v_item) <> 'object'
       OR length(trim(coalesce(v_item->>'product_slug', ''))) NOT BETWEEN 1 AND 120
       OR length(trim(coalesce(v_item->>'variant', ''))) NOT BETWEEN 1 AND 80
       OR coalesce(v_item->>'qty', '') !~ '^[1-9][0-9]*$' THEN
      RAISE EXCEPTION 'Invalid product or quantity';
    END IF;

    v_qty := (v_item->>'qty')::integer;

    IF v_qty > 50 THEN
      RAISE EXCEPTION 'Maximum quantity per item is 50';
    END IF;
  END LOOP;

  -- Lock products in consistent order to prevent stock race conditions
  PERFORM p.slug
  FROM public.products p
  WHERE p.slug IN (
    SELECT DISTINCT value->>'product_slug'
    FROM jsonb_array_elements(p_items)
  )
  ORDER BY p.slug
  FOR UPDATE;

  -- Every requested product and variant must be active
  SELECT count(*)
  INTO v_valid_count
  FROM jsonb_array_elements(p_items) AS x(value)
  JOIN public.products p
    ON p.slug = x.value->>'product_slug'
   AND p.is_active = true
  JOIN public.product_variants v
    ON v.product_slug = p.slug
   AND v.label = x.value->>'variant'
   AND v.is_active = true;

  IF v_valid_count <> v_item_count THEN
    RAISE EXCEPTION 'One or more products or variants are unavailable';
  END IF;

  -- Check combined quantity against shared product stock
  IF EXISTS (
    SELECT 1
    FROM (
      SELECT
        value->>'product_slug' AS slug,
        SUM((value->>'qty')::integer) AS requested_qty
      FROM jsonb_array_elements(p_items)
      GROUP BY value->>'product_slug'
    ) requested
    JOIN public.products p ON p.slug = requested.slug
    WHERE requested.requested_qty > p.stock
  ) THEN
    RAISE EXCEPTION 'Insufficient product stock';
  END IF;

  -- Deduct stock atomically
  UPDATE public.products AS p
  SET stock = p.stock - requested.requested_qty
  FROM (
    SELECT
      value->>'product_slug' AS slug,
      SUM((value->>'qty')::integer) AS requested_qty
    FROM jsonb_array_elements(p_items)
    GROUP BY value->>'product_slug'
  ) AS requested
  WHERE p.slug = requested.slug;

  -- Calculate subtotal using database prices only
  SELECT COALESCE(
    SUM(v.price * (x.value->>'qty')::integer), 0
  )
  INTO v_subtotal
  FROM jsonb_array_elements(p_items) AS x(value)
  JOIN public.product_variants v
    ON v.product_slug = x.value->>'product_slug'
   AND v.label = x.value->>'variant'
   AND v.is_active = true;

  -- Calculate shipping
  v_shipping := CASE
    WHEN p_delivery_method = 'express' THEN 350
    WHEN v_subtotal > 2500 THEN 0
    ELSE 120
  END;

  v_total := v_subtotal + v_shipping;

  -- Save order
  INSERT INTO public.orders (
    user_id,
    full_name,
    email,
    phone,
    address1,
    address2,
    city,
    state,
    pincode,
    delivery_method,
    payment_method,
    subtotal,
    shipping,
    total,
    status
  )
  VALUES (
    p_user_id,
    trim(p_customer->>'fullName'),
    trim(p_customer->>'email'),
    trim(p_customer->>'phone'),
    trim(p_customer->>'address1'),
    NULLIF(trim(coalesce(p_customer->>'address2', '')), ''),
    trim(p_customer->>'city'),
    trim(p_customer->>'state'),
    trim(p_customer->>'pincode'),
    p_delivery_method,
    'cod',
    v_subtotal,
    v_shipping,
    v_total,
    'placed'
  )
  RETURNING id, order_number
  INTO v_order_id, v_order_number;

  -- Save order items using database product names and prices
  INSERT INTO public.order_items (
    order_id,
    product_slug,
    product_name,
    variant,
    unit_price,
    qty
  )
  SELECT
    v_order_id,
    p.slug,
    p.name,
    v.label,
    v.price,
    (x.value->>'qty')::integer
  FROM jsonb_array_elements(p_items) AS x(value)
  JOIN public.products p
    ON p.slug = x.value->>'product_slug'
  JOIN public.product_variants v
    ON v.product_slug = p.slug
   AND v.label = x.value->>'variant'
   AND v.is_active = true;

  RETURN jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'shipping', v_shipping,
    'total', v_total,
    'payment_method', 'cod'
  );
END;
$$;

-- Only trusted server-side service role can execute this function
REVOKE ALL ON FUNCTION public.create_secure_order(uuid, jsonb, text, jsonb)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_secure_order(uuid, jsonb, text, jsonb)
TO service_role;
-- PREVENT INVALID ORDER CANCELLATION
CREATE OR REPLACE FUNCTION public.validate_order_status_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Cancelled orders cannot be reopened
  IF OLD.status = 'cancelled' AND NEW.status <> 'cancelled' THEN
    RAISE EXCEPTION 'Cancelled orders cannot be reopened';
  END IF;

  -- Shipped or completed orders cannot be cancelled
  IF NEW.status = 'cancelled'
     AND OLD.status IN ('shipped', 'out_for_delivery', 'delivered') THEN
    RAISE EXCEPTION 'This order can no longer be cancelled';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_order_status_change_trigger
BEFORE UPDATE OF status ON public.orders
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION public.validate_order_status_change();


-- RESTORE STOCK WHEN AN ORDER IS CANCELLED
CREATE OR REPLACE FUNCTION public.restore_cancelled_order_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM 'cancelled'
     AND NEW.status = 'cancelled' THEN

    UPDATE public.products AS p
    SET stock = p.stock + cancelled_items.total_qty
    FROM (
      SELECT
        product_slug,
        SUM(qty)::integer AS total_qty
      FROM public.order_items
      WHERE order_id = NEW.id
      GROUP BY product_slug
    ) AS cancelled_items
    WHERE p.slug = cancelled_items.product_slug;

  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER restore_cancelled_order_stock_trigger
AFTER UPDATE OF status ON public.orders
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status
      AND NEW.status = 'cancelled')
      EXECUTE FUNCTION public.restore_cancelled_order_stock();

-- Preserve orders if an authenticated user is deleted
ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_user_id_fkey;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES auth.users(id)
  ON DELETE SET NULL;