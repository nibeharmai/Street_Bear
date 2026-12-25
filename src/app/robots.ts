import { siteUrl } from "@/lib/meta";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      disallow: ["/cart", "/favorites", "/checkout", "/api/"],
    },
    sitemap: siteUrl + "/sitemap.xml",
  };
}
