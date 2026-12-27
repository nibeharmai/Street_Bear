import { products, url } from "@/data/products";
import { siteUrl } from "@/lib/meta";
export default function sitemap() {
  return [
    "/",
    "/about",
    "/catalog",
    "/reviews",
    "/delivery",
    "/contacts",
    ...products.map(url),
  ].map((path) => ({
    url: siteUrl + path,
  }));
}
