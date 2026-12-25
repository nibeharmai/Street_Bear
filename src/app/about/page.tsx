import { About } from "@/components/home/Stories";
import { meta } from "@/lib/meta";
export const metadata = meta("О нас", "/about");
export default function Page() {
  return <About page />;
}
