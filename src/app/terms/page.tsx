import { tg, manager } from "@/data/products";
import { meta } from "@/lib/meta";
export const metadata = meta("Соглашение", "/terms");
export default function Page() {
  return (
    <section className="page wrap prose">
      <h1>Соглашение</h1>
      <p>
        Это демонстрационный проект STREET BEAR. Цены, наличие, примеры отзывов
        и интерактивные модели представлены для знакомства с интерфейсом.
        Изображения созданы с помощью ИИ и могут отличаться от товара.
      </p>
      <p>
        Номер тестового заказа существует только на экране подтверждения. Оплата
        и доставка через эту версию сайта не выполняются. Для покупки обратись
        напрямую в{" "}
        <a className="underline" href={tg}>
          магазин
        </a>
        .
      </p>
    </section>
  );
}
