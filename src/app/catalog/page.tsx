import { Catalog } from "@/components/product/Shop";
import { meta } from "@/lib/meta";
export const metadata = meta("Каталог", "/catalog");
export default function Page() {
  return <Catalog />;
}
