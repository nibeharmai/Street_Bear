"use client";
import { useState } from "react";
import Link from "next/link";
import { useShop } from "@/store/shop";
import { Cart } from "./Cart";
const fields = [
  "Имя",
  "Фамилия",
  "Телефон",
  "Email",
  "Город",
  "Адрес",
  "Индекс",
];
export function Checkout() {
  const { cart, clear } = useShop();
  const [err, error] = useState<string[]>([]),
    [code, confirm] = useState("");
  if (code)
    return (
      <section className="page wrap empty">
        <small>STREET BEAR</small>
        <h2>Тестовый заказ {code}</h2>
        <p>Заказ не отправлен продавцу. Деньги не списывались.</p>
        <Link href="/catalog" className="btn">
          В каталог ↗
        </Link>
      </section>
    );
  if (!cart.length) return <Cart />;
  return (
    <section className="page wrap">
      <h1>Оформление</h1>
      <p>
        Тестовый заказ. Используйте вымышленные данные. Контакты остаются в
        браузере.
      </p>
      <div className="checkout">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const errors = fields.map((n, i) => {
              const v = String(data.get(n) || "").trim();
              return !v
                ? "Заполните поле"
                : (i === 2 && !/^\+?[\d\s()\-]+$/.test(v)) ||
                    (i === 2 && !/^\d{10,15}$/.test(v.replace(/\D/g, "")))
                  ? "Введите 10–15 цифр"
                  : i === 3 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)
                    ? "Проверьте email"
                    : i === 6 && !/^\d{6}$/.test(v)
                      ? "Введите 6 цифр"
                      : i < 2 && !/^[\p{L} -]+$/u.test(v)
                        ? "Укажите имя буквами"
                        : "";
            });
            error(errors);
            if (errors.some(Boolean)) return;
            confirm(
              "SB-" +
                Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) =>
                  x.toString(16).padStart(2, "0"),
                )
                  .join("")
                  .toUpperCase(),
            );
            clear();
            window.scrollTo(0, 0);
          }}
        >
          {fields.map((n, i) => (
            <label key={n}>
              {n}
              <input
                name={n}
                required
                type={i === 2 ? "tel" : i === 3 ? "email" : "text"}
                aria-invalid={!!err[i]}
              />
              {err[i] && <span role="alert">{err[i]}</span>}
            </label>
          ))}
          <label>
            Доставка
            <select>
              <option>Москва и область с примеркой</option>
              <option>Отправка в другой город</option>
            </select>
          </label>
          <label>
            Оплата
            <select>
              <option>Согласовать с продавцом</option>
            </select>
          </label>
          <label>
            Комментарий к заказу
            <textarea />
          </label>
          <button className="btn">Оформить тестовый заказ ↗</button>
        </form>
        <Cart summary />
      </div>
    </section>
  );
}
