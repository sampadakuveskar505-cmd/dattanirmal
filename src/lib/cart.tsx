
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartLine = {
  slug: string;
  name: string;
  variant: string;
  price: number;
  image: string;
  qty: number;
};

type CartState = {
  lines: CartLine[];
  buyNowLine: CartLine | null;
  wishlist: string[];
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  buyNow: (line: Omit<CartLine, "qty">, qty?: number) => void;
  clearBuyNow: () => void;
  remove: (slug: string, variant: string) => void;
  setQty: (slug: string, variant: string, qty: number) => void;
  clear: () => void;
  toggleWishlist: (slug: string) => void;
  count: number;
  subtotal: number;
};

const CartContext = createContext<CartState | null>(null);
const KEY = "konkan-cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [buyNowLine, setBuyNowLine] = useState<CartLine | null>(null);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);

      if (raw) {
        const parsed = JSON.parse(raw) as {
          lines?: CartLine[];
          wishlist?: string[];
        };

        setLines(parsed.lines ?? []);
        setWishlist(parsed.wishlist ?? []);
      }
    } catch {
      /* ignore corrupt storage */
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    try {
      localStorage.setItem(KEY, JSON.stringify({ lines, wishlist }));
    } catch {
      /* ignore quota errors */
    }
  }, [lines, wishlist, isLoaded]);

  // Add product to cart
  const add = useCallback(
    (line: Omit<CartLine, "qty">, qty = 1) => {
      setLines((prev) => {
        const i = prev.findIndex(
          (l) => l.slug === line.slug && l.variant === line.variant,
        );

        if (i === -1) {
          return [...prev, { ...line, qty }];
        }

        const next = [...prev];
        next[i] = {
          ...next[i]!,
          qty: next[i]!.qty + qty,
        };

        return next;
      });
    },
    [],
  );

  // Buy Now - keep product separate from cart
  const buyNow = useCallback(
    (line: Omit<CartLine, "qty">, qty = 1) => {
      setBuyNowLine({ ...line, qty });
    },
    [],
  );

  // Clear Buy Now selection
  const clearBuyNow = useCallback(() => {
    setBuyNowLine(null);
  }, []);

  // Remove product from cart
  const remove = useCallback((slug: string, variant: string) => {
    setLines((prev) =>
      prev.filter(
        (l) => !(l.slug === slug && l.variant === variant),
      ),
    );
  }, []);

  // Update cart product quantity
  const setQty = useCallback(
    (slug: string, variant: string, qty: number) => {
      setLines((prev) =>
        prev.flatMap((l) =>
          l.slug === slug && l.variant === variant
            ? qty <= 0
              ? []
              : [{ ...l, qty }]
            : [l],
        ),
      );
    },
    [],
  );

  // Clear cart
  const clear = useCallback(() => setLines([]), []);

  // Wishlist
  const toggleWishlist = useCallback((slug: string) => {
    setWishlist((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : [...prev, slug],
    );
  }, []);

  const value = useMemo<CartState>(
    () => ({
      lines,
      buyNowLine,
      wishlist,
      add,
      buyNow,
      clearBuyNow,
      remove,
      setQty,
      clear,
      toggleWishlist,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal: lines.reduce((n, l) => n + l.qty * l.price, 0),
    }),
    [
      lines,
      buyNowLine,
      wishlist,
      add,
      buyNow,
      clearBuyNow,
      remove,
      setQty,
      clear,
      toggleWishlist,
    ],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);

  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return ctx;
}
