import { Checkout } from "@/components/cart/Checkout";
import { meta } from "@/lib/meta";
export const metadata = meta("Оформление", "/checkout");
export default function Page() {
  return <Checkout />;
}
