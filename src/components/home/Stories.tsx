"use client";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, ArrowLeft } from "lucide-react";
import { useRef, useState } from "react";
import { motion } from "motion/react";
import { tg } from "@/data/products";
export function About({ page = false }: { page?: boolean }) {
  return (
    <section id="about" className={"wrap about " + (page ? "page" : "section")}>
      <div>
        <h1>О нас</h1>
        <small>[ 01 — ABOUT STREET BEAR ]</small>
        <p>
          Street Bear — московский магазин кроссовок. По Москве и области можно
          заказать доставку с примеркой. В другие города и страны магазин
          отправляет заказы по договорённости.
        </p>
        {page && (
          <p>
            Здесь собраны шесть силуэтов из баскетбола, футбола, бега и
            скейтбординга. Сравни материалы, рассмотри подошву в 3D и сохрани
            любимые пары. Актуальные цены и размеры уточни у магазина.
          </p>
        )}
        {page ? (
          <a className="btn" href={tg}>
            Канал магазина <ArrowUpRight />
          </a>
        ) : (
          <Link className="btn" href="/about">
            Узнать больше <ArrowUpRight />
          </Link>
        )}
      </div>
      <motion.img
        initial={{ clipPath: "inset(5% 0 5% 0)" }}
        whileInView={{ clipPath: "inset(0% 0 0% 0)" }}
        transition={{ duration: 1 }}
        src="/images/products/nike-air-force-1/editorial.webp"
        loading="lazy"
        alt="Белые кроссовки на ступенях в городе"
      />
    </section>
  );
}
export function Marquee() {
  return (
    <div aria-hidden className="ticker">
      <div>
        {[0, 1, 2, 3].map((n) => (
          <span key={n}>
            Street Bear — <b>Sneakers</b> — Street Culture —{" "}
          </span>
        ))}
      </div>
    </div>
  );
}
const examples = [
  [
    "Nike Air Force 1",
    "Подвернул джинсы, и стало видно всю пару. Белая кожа особенно хорошо смотрится с синим денимом.",
  ],
  [
    "Adidas Samba OG",
    "Выбирала между двумя размерами. На примерке сразу стало понятно, в каком удобнее ходить.",
  ],
  [
    "New Balance 9060",
    "Искал объёмные кроссовки под широкие брюки. У этой пары нравится, как выглядит пятка сбоку.",
  ],
  [
    "Vans Old Skool",
    "Знакомая форма и ничего лишнего. Ношу с чёрными брюками и плотными белыми носками.",
  ],
  [
    "Converse Chuck Taylor",
    "Легко затянуть шнурки так, чтобы у щиколотки было чуть свободнее.",
  ],
  [
    "ASICS GEL-KAYANO 14",
    "Понравился контраст светлой сетки и чёрных полос. Вживую видно каждый слой.",
  ],
];
export function Reviews({ page = false }: { page?: boolean }) {
  const ref = useRef<HTMLDivElement>(null),
    [progress, set] = useState(0),
    start = useRef(0);
  function move(d: number) {
    let box = ref.current!;
    box.scrollBy({
      left: d * (box.firstElementChild!.clientWidth + 16),
      behavior: "smooth",
    });
  }
  return (
    <section className="reviews">
      <div className={"wrap " + (page ? "page" : "section")}>
        <div className="row">
          <h1>
            Люди
            <br />о нас
          </h1>
          <small>Отзывы покупателей</small>
        </div>
        <p>Примеры оформления. Подтверждённых отзывов пока нет.</p>
        <div
          className={page ? "reviewGrid" : "rail"}
          ref={ref}
          onScroll={(e) => {
            const el = e.currentTarget;
            set(el.scrollLeft / (el.scrollWidth - el.clientWidth));
          }}
          onPointerDown={(e) => {
            if (page || e.pointerType !== "mouse") return;
            start.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerUp={(e) => {
            if (
              e.currentTarget.hasPointerCapture(e.pointerId) &&
              e.pointerType === "mouse" &&
              Math.abs(start.current - e.clientX) > 30
            )
              move(Math.sign(start.current - e.clientX));
          }}
        >
          {examples.map(([name, body]) => (
            <article key={name}>
              <small>Пример отзыва</small>
              <p>«{body}»</p>
              <b>{name}</b>
            </article>
          ))}
        </div>
        {!page && (
          <div className="row">
            <Link className="btn white" href="/reviews">
              Все отзывы <ArrowUpRight />
            </Link>
            <div className="track">
              <i style={{ width: 20 + 80 * progress + "%" }} />
            </div>
            <div className="flex gap-2">
              <button
                className="round"
                disabled={progress <= 0}
                onClick={() => move(-1)}
                aria-label="Предыдущий отзыв"
              >
                <ArrowLeft />
              </button>
              <button
                className="round"
                disabled={progress >= 0.998}
                onClick={() => move(1)}
                aria-label="Следующий отзыв"
              >
                <ArrowRight />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
