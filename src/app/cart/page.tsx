import { Cart } from "@/components/cart/Cart";
import { meta } from "@/lib/meta";
export const metadata = meta("Корзина", "/cart");
export default function Page() {
  return <Cart />;
}
