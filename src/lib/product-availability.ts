const COMING_SOON_PRODUCTS = [
  "premium-devgad-hapus",
  "devgad-alphonso-mango-dozen",
  "alphonso-family-box",
];

export function isComingSoonProduct(slug: string): boolean {
  if (slug === "ole-kaju") {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    return today < "2027-01-01";
  }

  return COMING_SOON_PRODUCTS.includes(slug);
}