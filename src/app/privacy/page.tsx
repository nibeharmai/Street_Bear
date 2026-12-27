import { tg, manager } from "@/data/products";
import { meta } from "@/lib/meta";
export const metadata = meta("Конфиденциальность", "/privacy");
export default function Page() {
  return (
    <section className="page wrap prose">
      <h1>Конфиденциальность</h1>
      <p>
        Корзина и избранное сохраняются в LocalStorage этого браузера. Фильтры и
        отметка о загрузке хранятся до конца сеанса. Чтобы удалить эти записи,
        очисти данные сайта в браузере.
      </p>
      <p>
        Форма тестового заказа проверяет введённые данные на устройстве. Она не
        пересылает их магазину и не сохраняет в базе. Пользуйся вымышленными
        данными. При переходе в Telegram действуют правила этого сервиса.
      </p>
    </section>
  );
}
