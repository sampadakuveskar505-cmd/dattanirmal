
import { Link } from "@tanstack/react-router";
import { Heart, Star, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCart } from "@/lib/cart";
import { stockLabel, type Product } from "@/data/catalog";

export function ProductCard({ product }: { product: Product }) {
  const { add, toggleWishlist, wishlist } = useCart();

  const stock = stockLabel(product.stock);
const isComingSoon = [
  "premium-devgad-hapus",
  "devgad-alphonso-mango-dozen",
  "alphonso-family-box",
  "ole-kaju",
].includes(product.slug);
  const wished = wishlist.includes(product.slug);
  const defaultVariant = product.variants[0];

  const handleAddToCart = () => {
    if (isComingSoon || !defaultVariant || product.stock <= 0) return;

    add(
      {
        slug: product.slug,
        name: product.name,
        variant: defaultVariant.label,
        price: defaultVariant.price,
        image: product.image,
      },
      1
    );
  };

  return (
    <article className="group surface-card flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
      <div className="relative aspect-4/3 overflow-hidden bg-muted">
        <Link
          to="/product/$slug"
          params={{ slug: product.slug }}
          aria-label={product.name}
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            width={800}
            height={600}
            className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </Link>

        {isComingSoon && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground shadow">
            Coming Soon
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.slug)}
          aria-label={
            wished
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={wished}
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-card/90 shadow-[var(--shadow-soft)] transition-colors hover:bg-card"
        >
          <Heart
            className={cn(
              "size-4",
              wished && "fill-accent text-accent"
            )}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <p className="text-[0.68rem] uppercase tracking-[0.18em] text-muted-foreground">
          {product.category.replace(/-/g, " ")}
        </p>

        <h3 className="font-serif text-lg leading-snug">
          <Link
            to="/product/$slug"
            params={{ slug: product.slug }}
            className="hover:text-accent"
          >
            {product.name}
          </Link>
        </h3>

        <p className="line-clamp-2 text-sm text-muted-foreground">
          {product.shortDescription}
        </p>

        <div className="flex items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
            <Star
              className="size-3.5 fill-primary text-primary"
              aria-hidden
            />
            {product.rating}
          </span>

          <span className="text-xs text-muted-foreground">
            ({product.reviews})
          </span>

          <span
            className={cn(
              "ml-auto text-xs font-medium",
              !isComingSoon && stock === "In Stock" && "text-leaf",
              !isComingSoon && stock === "Low Stock" && "text-accent",
              !isComingSoon && stock === "Out of Stock" && "text-destructive",
              isComingSoon && "text-accent"
            )}
          >
            {isComingSoon ? "Coming Soon" : stock}
          </span>
        </div>

        <p className="text-xs text-muted-foreground">
          {product.weight}
        </p>

        <div className="mt-auto flex flex-col gap-2 pt-3">
          <Button
            className="w-full"
            onClick={handleAddToCart}
            disabled={isComingSoon || product.stock <= 0 || !defaultVariant}
          >
            <ShoppingCart className="mr-2 size-4" />
            {isComingSoon ? "Coming Soon" : "Add to Cart"}
          </Button>

          <Button variant="outline" className="w-full" asChild>
            <Link
              to="/product/$slug"
              params={{ slug: product.slug }}
            >
              View Details
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
