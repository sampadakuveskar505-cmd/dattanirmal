
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listLiveProducts,
  type LiveProduct,
} from "@/lib/shop.functions";
import {
  products as staticProducts,
  type Product,
} from "@/data/catalog";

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

    // Keep previously fetched data while refreshing.
    placeholderData: (previousData) => previousData,

    // Avoid frequent unnecessary API calls.
    staleTime: 2 * 60 * 1000,

    // Retry temporary network/server failures.
    retry: 2,
    retryDelay: 1000,

    // Avoid refetching every time the user returns to the tab.
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const map = useMemo(() => {
    const m = new Map<string, LiveProduct>();

    for (const row of query.data ?? []) {
      m.set(row.slug, row);
    }

    return m;
  }, [query.data]);

  return {
    map,
    ready: query.isFetched,
    error: query.error,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isSuccess: query.isSuccess,
  };
}

/** Full catalog with live pricing/stock applied and hidden inactive products removed. */
export function useLiveCatalog(): Product[] {
  const { map, ready, error } = useLiveProducts();

  return useMemo(() => {
    // Keep the static catalogue visible if the database request fails.
    if (error || !ready) {
      return staticProducts;
    }

    return staticProducts
      .filter((p) => map.has(p.slug))
      .map((p) => mergeProduct(p, map.get(p.slug)));
  }, [map, ready, error]);
}
