
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listLiveProducts, type LiveProduct } from "@/lib/shop.functions";
import { products as staticProducts, type Product } from "@/data/catalog";

/** Merge live database price / mrp / stock onto the static catalog entry. */
export function mergeProduct(
  p: Product,
  live: LiveProduct | undefined,
): Product {
  if (!live) return p;

  const delta = live.price - p.price;

  return {
    ...p,
    price: live.price,
    mrp: live.mrp > 0 ? live.mrp : p.mrp,
    stock: live.stock,
    variants: p.variants.map((v, i) =>
      i === 0
        ? { ...v, price: live.price }
        : { ...v, price: Math.max(0, v.price + delta) },
    ),
  };
}

export function useLiveProducts() {
  const fetchLive = useServerFn(listLiveProducts);

  const query = useQuery({
    queryKey: ["live-products"],
    queryFn: () => fetchLive(),
    staleTime: 30_000,
    retry: 1,
  });

  const map = useMemo(() => {
    const m = new Map<string, LiveProduct>();

    for (const row of query.data ?? []) {
      m.set(row.slug, row);
    }

    return m;
  }, [query.data]);

  // Fetch completion is independent of how many products are returned.
  const ready = query.isFetched;

  return {
    map,
    ready,
    error: query.error,
    isLoading: query.isLoading,
  };
}

/** Full catalog with live pricing/stock applied and hidden inactive products removed. */
export function useLiveCatalog(): Product[] {
  const { map, ready, error } = useLiveProducts();

  return useMemo(() => {
    // If Supabase fetch fails, keep the static catalogue visible.
    if (error) return staticProducts;

    if (!ready) return staticProducts;

    return staticProducts
      .filter((p) => map.has(p.slug))
      .map((p) => mergeProduct(p, map.get(p.slug)));
  }, [map, ready, error]);
}