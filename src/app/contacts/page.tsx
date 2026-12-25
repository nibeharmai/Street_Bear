import { tg, manager } from "@/data/products";
import { meta } from "@/lib/meta";
export const metadata = meta("Контакты", "/contacts");
export default function Page() {
  return (
    <section className="page wrap prose">
      <h1>Контакты</h1>
      <h3>Street Bear Store · Москва</h3>
      <p>
        Для подбора размера пришли менеджеру название модели, артикул и длину
        стопы. Перед заказом уточни цену и наличие.
      </p>
      <a className="btn" href={manager}>
        Написать менеджеру ↗
      </a>
      <p>
        <a className="underline" href={tg}>
          Telegram магазина ↗
        </a>
      </p>
    </section>
  );
}
