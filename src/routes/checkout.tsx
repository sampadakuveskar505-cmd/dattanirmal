
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/site/PageShell";
import { useCart } from "@/lib/cart";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout | DattaNirmal" },
      {
        name: "description",
        content: "Enquire about Devgad Alphonso mangoes and Kokani products.",
      },
    ],
  }),
  component: Checkout,
});

function Checkout() {
  const { lines, buyNowLine } = useCart();

  // Buy Now takes priority; otherwise use cart products.
  const checkoutLines = buyNowLine ? [buyNowLine] : lines;

  const itemsMessage = checkoutLines
    .map(
      (item, index) =>
        `${index + 1}. ${item.name}\n   Variant: ${item.variant}\n   Quantity: ${item.qty}`,
    )
    .join("\n\n");

  const message = [
    "DattaNirmal – New Order Enquiry",
    "",
    "Hello! I want to enquire about these products:",
    "",
    itemsMessage,
    "",
    "Please share the price and delivery details.",
    "",
    "Thank you!",
  ].join("\n");

  const whatsappUrl = `https://wa.me/919284821855?text=${encodeURIComponent(message)}`;

  return (
    <>
      <PageHero
        eyebrow="Checkout"
        title="Your Selected Products"
      />

      <div className="container-page max-w-3xl py-12">
        <div className="surface-card space-y-6 p-6 sm:p-8">
          {checkoutLines.length === 0 ? (
            <div className="space-y-4 text-center">
              <h2 className="font-serif text-xl">
                Your cart is empty
              </h2>

              <p className="text-sm text-muted-foreground">
                Please select products before making an enquiry.
              </p>

              <Button asChild>
                <Link to="/shop">Explore Products</Link>
              </Button>
            </div>
          ) : (
            <>
              <div>
                <h2 className="font-serif text-2xl">
                  Order Enquiry
                </h2>

                <p className="mt-2 text-sm text-muted-foreground">
                  Review your selected products and enquire with us on WhatsApp.
                </p>
              </div>

              <div className="space-y-4">
                {checkoutLines.map((item, index) => (
                  <div
                    key={`${item.slug}-${item.variant}`}
                    className="rounded-xl border border-border p-4"
                  >
                    <p className="font-medium">
                      {index + 1}. {item.name}
                    </p>

                    <p className="mt-2 text-sm text-muted-foreground">
                      Variant: {item.variant}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      Quantity: {item.qty}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-sm">
                  The price and delivery details will be shared with you on WhatsApp.
                </p>
              </div>

              <Button
                asChild
                className="w-full bg-[#25D366] text-white hover:bg-[#1DA851]"
              >
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="mr-2 size-4" />
                  Enquire on WhatsApp
                </a>
              </Button>

              <Button
                asChild
                variant="outline"
                className="w-full"
              >
                <Link to="/shop">Continue Shopping</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
