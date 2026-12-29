
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  MessageCircle,
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/site/PageShell";
import { useCart } from "@/lib/cart";
import { useLiveProducts } from "@/lib/live-products";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Cart | DattaNirmal Farms" },
      {
        name: "description",
        content:
          "Review your selected Devgad Alphonso mangoes and Kokani products before enquiring on WhatsApp.",
      },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { lines, remove, setQty, count } = useCart();
  const { map, isSuccess } = useLiveProducts();

  // Remove products only after a successful live products fetch.
  useEffect(() => {
    if (!isSuccess) return;

    lines.forEach((item) => {
      if (!map.has(item.slug)) {
        remove(item.slug, item.variant);
      }
    });
  }, [isSuccess, map, lines, remove]);

  // Keep cart items visible if the live products request fails.
  const visibleLines = isSuccess
    ? lines.filter((item) => map.has(item.slug))
    : lines;

  // Validate stock only after a successful live products fetch.
  const hasStockIssue =
    isSuccess &&
    visibleLines.some((item) => {
      const liveProduct = map.get(item.slug);

      return (
        !liveProduct ||
        liveProduct.stock <= 0 ||
        item.qty > liveProduct.stock
      );
    });

  const orderOnWhatsApp = () => {
    if (!isSuccess || visibleLines.length === 0 || hasStockIssue) {
      return;
    }

    const productDetails = visibleLines
      .map(
        (item, index) =>
          `${index + 1}. ${item.name}\nVariant: ${item.variant}\nQuantity: ${item.qty}`,
      )
      .join("\n\n");

    const message = `DattaNirmal – New Order Enquiry

Hello! I want to enquire about these products:

${productDetails}

Total Items: ${count}

Please share the price and delivery details.

Thank you!`;

    const whatsappUrl = `https://wa.me/919284821855?text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <PageHero
        eyebrow="Shopping Cart"
        title="Your Selected Products"
      />

      <div className="container-page py-16">
        <div className="surface-card mx-auto max-w-2xl p-8 sm:p-12">
          <div className="text-center">
            <ShoppingBag className="mx-auto size-12 text-accent" />

            <h2 className="mt-5 font-serif text-2xl font-semibold">
              {visibleLines.length > 0
                ? "Your Cart"
                : "Your Cart is Empty"}
            </h2>

            <p className="mt-3 text-sm text-muted-foreground">
              {visibleLines.length > 0
                ? "Update your product quantities or remove products before continuing to WhatsApp."
                : "Choose your favourite products and add them to your cart."}
            </p>
          </div>

          {visibleLines.length > 0 && (
            <>
              <ul className="mt-8 space-y-4">
                {visibleLines.map((item) => {
                  const liveProduct = map.get(item.slug);

                  const availableStock = isSuccess
                    ? liveProduct?.stock ?? 0
                    : undefined;

                  const stockExceeded =
                    availableStock !== undefined &&
                    item.qty > availableStock;

                  return (
                    <li
                      key={`${item.slug}-${item.variant}`}
                      className="flex items-center gap-3 rounded-xl border border-border p-4"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="size-16 shrink-0 rounded-lg object-cover"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{item.name}</p>

                        <p className="mt-1 text-sm text-muted-foreground">
                          Pack: {item.variant}
                        </p>

                        {isSuccess && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {availableStock === 0
                              ? "Out of Stock"
                              : `Available stock: ${availableStock}`}
                          </p>
                        )}

                        <div className="mt-3 inline-flex items-center rounded-full border border-border">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={`Decrease quantity of ${item.name}`}
                            disabled={item.qty <= 1}
                            onClick={() =>
                              setQty(
                                item.slug,
                                item.variant,
                                item.qty - 1,
                              )
                            }
                          >
                            <Minus className="size-3.5" />
                          </Button>

                          <span
                            className="w-9 text-center text-sm font-medium"
                            aria-live="polite"
                          >
                            {item.qty}
                          </span>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={`Increase quantity of ${item.name}`}
                            disabled={
                              isSuccess &&
                              (availableStock === undefined ||
                                item.qty >= availableStock)
                            }
                            onClick={() => {
                              if (!isSuccess) {
                                setQty(
                                  item.slug,
                                  item.variant,
                                  item.qty + 1,
                                );
                                return;
                              }

                              if (
                                availableStock !== undefined &&
                                item.qty < availableStock
                              ) {
                                setQty(
                                  item.slug,
                                  item.variant,
                                  item.qty + 1,
                                );
                              }
                            }}
                          >
                            <Plus className="size-3.5" />
                          </Button>
                        </div>

                        {stockExceeded && (
                          <p className="mt-2 text-xs text-destructive">
                            Please reduce quantity to {availableStock}.
                          </p>
                        )}
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${item.name}`}
                        title="Remove product"
                        onClick={() =>
                          remove(item.slug, item.variant)
                        }
                        className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-5" />
                      </Button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-6 rounded-xl bg-muted p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Total Products
                  </span>
                  <span className="font-medium">
                    {visibleLines.length}
                  </span>
                </div>

                <div className="mt-2 flex justify-between">
                  <span className="text-muted-foreground">
                    Total Quantity
                  </span>
                  <span className="font-medium">{count}</span>
                </div>

                <p className="mt-3 text-xs text-muted-foreground">
                  Final prices and delivery charges will be confirmed on WhatsApp.
                </p>
              </div>
            </>
          )}

          {hasStockIssue && (
            <p className="mt-4 text-sm text-destructive" role="alert">
              Please update the quantity or remove unavailable products before checkout.
            </p>
          )}

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            {visibleLines.length > 0 ? (
              <Button
                size="lg"
                className="gap-2 bg-[#25D366] text-white hover:bg-[#1DA851]"
                onClick={orderOnWhatsApp}
                disabled={!isSuccess || hasStockIssue}
              >
                <MessageCircle className="size-5" />
                Order on WhatsApp
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link to="/shop">Browse Products</Link>
              </Button>
            )}

            <Button asChild size="lg" variant="outline">
              <Link to="/shop">Continue Shopping</Link>
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
