
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const listMyOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("orders")
      .select(
        "id, order_number, status, total, created_at, order_items(product_name, variant, qty, unit_price)",
      )
      .order("created_at", { ascending: false })
      .limit(25);

    if (error) throw new Error(error.message);

    return data ?? [];
  });

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", context.userId)
      .maybeSingle();

    const { data: isAdmin } = await context.supabase.rpc(
      "has_role",
      {
        _user_id: context.userId,
        _role: "admin",
      },
    );

    return {
      profile: data ?? null,
      isAdmin: Boolean(isAdmin),
      email: context.claims?.email ?? null,
    };
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        fullName: z.string().max(120),
        phone: z.string().max(20),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .upsert({
        id: context.userId,
        full_name: data.fullName,
        phone: data.phone,
      });

    if (error) throw new Error(error.message);

    return { ok: true };
  });
