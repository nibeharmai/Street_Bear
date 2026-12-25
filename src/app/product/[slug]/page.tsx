import Link from "next/link";
import { notFound } from "next/navigation";
import { products, url, money, photo } from "@/data/products";
import { Gallery } from "@/components/product/Gallery";
import { Buy, Grid } from "@/components/product/Shop";
import { meta } from "@/lib/meta";
export function generateStaticParams() {
  return products.map(({ slug }) => ({ slug }));
}
type Params = { params: Promise<{ slug: string }> };
async function product({ params }: Params) {
  const { slug } = await params;
  return products.find((p) => p.slug === slug) || notFound();
}
export async function generateMetadata(props: Params) {
  const p = await product(props);
  return meta(
    p.brand + " " + p.model,
    url(p),
    p.description.slice(0, 155),
    photo(p),
  );
}
export default async function Page(props: Params) {
  const p = await product(props),
    next = products[(p.id + 1) % 6];
  return (
    <div className="wrap page pdp">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.brand + " " + p.model,
            brand: { "@type": "Brand", name: p.brand },
            sku: p.sku,
            color: p.color,
            description: p.description,
          }),
        }}
      />
      <div className="product">
        <Gallery p={p} />
        <section className="details">
          <small>
            <Link href="/">Главная</Link> / <Link href="/catalog">Каталог</Link>{" "}
            / {p.brand}
          </small>
          <h1>
            <span>{p.brand}</span>
            {p.model}
          </h1>
          <p>{p.color}</p>
          <small>Арт. {p.sku}</small>
          <h3>{money(p.price)}</h3>
          <Buy p={p} />
          <details open>
            <summary>Описание</summary>
            <p>{p.description}</p>
          </details>
          <details>
            <summary>Характеристики</summary>
            {p.features.map((f) => (
              <p key={f}>{f}</p>
            ))}
          </details>
          <details>
            <summary>Доставка и возврат</summary>
            <p>
              Доставка с примеркой по Москве и области. Условия возврата
              уточните до оформления.
            </p>
            <Link className="underline" href="/delivery">
              Подробнее ↗
            </Link>
          </details>
        </section>
      </div>
      <div className="feature">
        <img loading="lazy" src={photo(p, 4)} alt={p.model + " в городе"} />
        <h2>{p.story}</h2>
        <img
          loading="lazy"
          src={"/images/products/" + p.slug + "/editorial.webp"}
          alt={p.model + " в движении"}
        />
      </div>
      <h2 className="related">Вам также может понравиться</h2>
      <Grid items={[1, 2, 3].map((i) => products[(p.id + i) % 6])} />
      <Link className="nextProduct" href={url(next)}>
        <small>Следующая модель</small>
        <h2>
          {next.brand} {next.model} ↗
        </h2>
      </Link>
    </div>
  );
}
