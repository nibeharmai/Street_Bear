import { Reviews } from "@/components/home/Stories";
import { meta } from "@/lib/meta";
export const metadata = meta("Отзывы", "/reviews");
export default function Page() {
  return <Reviews page />;
}
