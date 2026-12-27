import { Hero } from "@/components/home/Hero";
import { About, Marquee, Reviews } from "@/components/home/Stories";
import { Catalog } from "@/components/product/Shop";
import { meta } from "@/lib/meta";
export const metadata = meta("STREET BEAR — Кроссовки для города", "/");
export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Marquee />
      <Catalog home />
      <Reviews />
    </>
  );
}
