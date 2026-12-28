
import {
  Menu,
  Search,
  Heart,
  User,
  Home,
  Store,
  MessageCircle,
  ShoppingCart,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo.png";

const nav = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/devgad-mangoes", label: "Devgad Mangoes" },
  { to: "/kokani-products", label: "Kokani Products" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact" },
] as const;

function Logo() {
  return (
    <Link to="/" aria-label="DattaNirmal Farms home">
      <img
        src={logo}
        alt="DattaNirmal Farms"
        className="h-35 w-auto object-contain"
      />
    </Link>
  );
}

export function Header() {
  const { wishlist, count } = useCart();
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setSignedIn(Boolean(data.user));
    });
  }, []);

  return (
    <>
      <div className="bg-secondary text-secondary-foreground">
        <p className="container-page py-2 text-center text-xs sm:text-sm">
          Fresh Devgad Alphonso Mangoes — Direct from Konkan Farms
        </p>
      </div>

      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="container-page flex h-18 items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu />
                </Button>
              </SheetTrigger>

              <SheetContent side="left" className="w-[17rem] p-6">
                <SheetTitle className="font-serif text-xl">
                  Menu
                </SheetTitle>

                <nav className="mt-6 flex flex-col gap-1">
                  {nav.map((n) => (
                    <Link
                      key={n.to}
                      to={n.to}
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
                    >
                      {n.label}
                    </Link>
                  ))}

                  <Link
                    to="/cart"
                    onClick={() => setOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted"
                  >
                    Cart ({count})
                  </Link>
                </nav>
              </SheetContent>
            </Sheet>

            <Logo />
          </div>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 lg:flex"
          >
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: n.to === "/" }}
                className="rounded-full px-3.5 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground data-[status=active]:bg-muted data-[status=active]:text-foreground"
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              asChild
              aria-label="Search products"
            >
              <Link to="/shop">
                <Search />
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              asChild
              aria-label={`Cart, ${count} items`}
            >
              <Link to="/cart" className="relative">
                <ShoppingCart />
                {count > 0 && <Dot n={count} />}
              </Link>
            </Button>

            {!signedIn && (
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link to="/auth" search={{ redirect: "/account" }}>
                  Sign in
                </Link>
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              asChild
              aria-label="Account"
              className="hidden sm:inline-flex"
            >
              <Link to="/account">
                <User />
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              asChild
              aria-label={`Wishlist, ${wishlist.length} items`}
            >
              <Link to="/account" className="relative">
                <Heart />
                {wishlist.length > 0 && <Dot n={wishlist.length} />}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-background/95 backdrop-blur md:hidden"
      >
        {[
          { to: "/", label: "Home", Icon: Home },
          { to: "/shop", label: "Shop", Icon: Store },
          { to: "/cart", label: "Cart", Icon: ShoppingCart },
          { to: "/account", label: "Account", Icon: User },
        ].map(({ to, label, Icon }) => (
          <Link
            key={label}
            to={to}
            className="flex flex-col items-center gap-1 py-2.5 text-[0.68rem] font-medium text-muted-foreground data-[status=active]:text-accent"
            activeOptions={{ exact: to === "/" }}
          >
            <span className="relative">
              <Icon className="size-5" aria-hidden />
              {label === "Cart" && count > 0 && (
                <Dot n={count} />
              )}
            </span>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

function Dot({ n }: { n: number }) {
  return (
    <span className="absolute -right-2 -top-2 grid size-4.5 min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[0.6rem] font-semibold text-accent-foreground">
      {n}
    </span>
  );
}
