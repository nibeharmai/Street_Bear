import { Favorites } from "@/components/product/Shop";
import { meta } from "@/lib/meta";
export const metadata = meta("Избранное", "/favorites");
export default function Page() {
  return <Favorites />;
}
