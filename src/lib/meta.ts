const domain =
  process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
export const siteUrl = new URL(
  process.env.SITE_URL?.trim() ||
    (domain ? `https://${domain}` : "http://localhost:3000"),
).origin;

export function meta(
  title: string,
  path: string,
  description = "Коллекция городских кроссовок STREET BEAR. Шесть моделей, интерактивный обзор и подбор размера.",
  image = "/images/air.webp",
) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: title + " — STREET BEAR",
      description,
      url: path,
      images: [image],
      locale: "ru_RU",
    },
  };
}
