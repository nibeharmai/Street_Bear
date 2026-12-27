"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Heart,
  Eye,
  SlidersHorizontal,
} from "lucide-react";
import { motion } from "motion/react";
import { Product, products, photo, money, number, url } from "@/data/products";
import { available, sizeName } from "@/data/stock";
import { useShop } from "@/store/shop";
export function Save({ id }: { id: number }) {
  const { fav, save } = useShop(),
    active = fav.includes(id);
  return (
    <button
      className="save"
      aria-pressed={active}
      aria-label={active ? "Убрать из избранного" : "В избранное"}
      onClick={() => save(id)}
    >
      <motion.span
        key={String(active)}
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
      >
        <Heart fill={active ? "currentColor" : "none"} />
      </motion.span>
    </button>
  );
}
export function Buy({ p, quick = false }: { p: Product; quick?: boolean }) {
  const [size, pick] = useState(0),
    [error, warn] = useState(false),
    [done, ok] = useState(false),
    { add, open } = useShop();
  return (
    <div className="buy">
      <div className="row">
        <b>Размер EU</b>
        <button className="underline" onClick={() => open("guide")}>
          Таблица размеров ↗
        </button>
      </div>
      <div className="sizes">
        {p.sizes.map((n) => (
          <button
            key={n}
            disabled={!available(p.id, n)}
            aria-pressed={n === size}
            onClick={() => {
              pick(n);
              warn(false);
            }}
          >
            {sizeName(n)}
          </button>
        ))}
      </div>
      {error && <p role="alert">Сначала выберите доступный размер</p>}
      <div className={quick ? "actions" : "actions fixedBuy"}>
        <button
          className="btn"
          onClick={() => {
            if (!size) {
              warn(true);
              document
                .querySelector(".sizes")
                ?.scrollIntoView({ block: "center" });
              return;
            }
            add(p.id, size);
            ok(true);
            setTimeout(() => ok(false), 1100);
          }}
        >
          <span className="mobilePrice">{money(p.price)}</span>
          {done ? (
            <>
              Добавлено <Check />
            </>
          ) : (
            "Добавить в корзину"
          )}
        </button>
        <Save id={p.id} />
      </div>
    </div>
  );
}
export function Card({ p }: { p: Product }) {
  const open = useShop((s) => s.open);
  return (
    <article
      className="card"
      onClickCapture={(e) => {
        const a = (e.target as HTMLElement).closest("a");
        if (
          !a ||
          e.ctrlKey ||
          e.metaKey ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        const el = e.currentTarget.querySelector(".imageBox")!;
        const { x, y, width, height } = el.getBoundingClientRect();
        sessionStorage.setItem(
          "sb-origin",
          JSON.stringify({
            x,
            y,
            width,
            height,
            slug: p.slug,
            time: Date.now(),
          }),
        );
      }}
    >
      <div className="imageBox">
        <Link href={url(p)} aria-label={p.brand + " " + p.model}>
          <img loading="lazy" src={photo(p)} alt={p.brand + " " + p.model} />
          <img className="second" loading="lazy" src={photo(p, 1)} alt="" />
          <span className="watch">
            Смотреть <ArrowUpRight size={17} />
          </span>
        </Link>
        <small>{number(p.id + 1)} / 06</small>
        <Save id={p.id} />
        <button
          className="quick"
          title="Быстрый просмотр"
          aria-label="Быстрый просмотр"
          onClick={() => open(p.id)}
        >
          <Eye />
        </button>
      </div>
      <Link href={url(p)}>
        <div className="row">
          <b>{p.brand}</b>
          <b>{money(p.price)}</b>
        </div>
        <h3>{p.model}</h3>
        <div className="shade">{p.color}</div>
        <div className="available">
          {p.sizes
            .filter((n) => available(p.id, n))
            .map(sizeName)
            .join(" · ")}
        </div>
      </Link>
    </article>
  );
}
export function Grid({ items }: { items: Product[] }) {
  return (
    <div className="cards">
      {items.map((p) => (
        <Card p={p} key={p.id} />
      ))}
    </div>
  );
}
const defaults = {
  brand: "Все",
  size: "",
  color: "",
  min: "",
  max: "",
  stock: false,
  sort: "",
  expanded: false,
};
export function Catalog({ home = false }: { home?: boolean }) {
  const [f, set] = useState(defaults);
  const key = home ? "sb-home" : "sb-catalog";
  useEffect(() => {
    const v = sessionStorage.getItem(key);
    if (v) set(JSON.parse(v));
  }, [key]);
  function update(changes: Partial<typeof defaults>) {
    const next = { ...f, ...changes };
    set(next);
    sessionStorage.setItem(key, JSON.stringify(next));
  }
  let items = products.filter(
    (p) =>
      (f.brand === "Все" || f.brand === p.brand) &&
      (!f.size || p.sizes.includes(+f.size)) &&
      (!f.color || p.tone === f.color) &&
      (!f.stock ||
        p.sizes.some(
          (s) => (!f.size || +f.size === s) && available(p.id, s),
        )) &&
      p.price >= +f.min &&
      (!f.max || p.price <= +f.max),
  );
  items.sort((a, b) =>
    f.sort === "asc"
      ? a.price - b.price
      : f.sort === "desc"
        ? b.price - a.price
        : f.sort === "name"
          ? a.brand.localeCompare(b.brand)
          : a.id - b.id,
  );
  return (
    <section className={"wrap " + (home ? "section" : "page")} id="catalog">
      <div className="row">
        <h1>Каталог</h1>
        <small>[ {number(items.length)} / 06 ]</small>
      </div>
      <div className="filters">
        <div className="brands">
          {["Все", ...products.map((p) => p.brand)].map((b) => (
            <button
              aria-pressed={f.brand === b}
              onClick={() => update({ brand: b })}
              key={b}
            >
              {b}
            </button>
          ))}
        </div>
        <button
          aria-expanded={f.expanded}
          onClick={() => update({ expanded: !f.expanded })}
        >
          <SlidersHorizontal size={17} /> Фильтры
          {(f.size || f.stock || f.color || f.min || f.max) && " •"}
        </button>
        <select
          aria-label="Сортировка"
          value={f.sort}
          onChange={(e) => update({ sort: e.target.value })}
        >
          <option value="">По умолчанию</option>
          <option value="asc">Сначала дешевле</option>
          <option value="desc">Сначала дороже</option>
          <option value="name">По названию</option>
        </select>
      </div>
      {f.expanded && (
        <div className="more">
          <select
            aria-label="Размер"
            value={f.size}
            onChange={(e) => update({ size: e.target.value })}
          >
            <option value="">Размер EU</option>
            {[...new Set(products.flatMap((p) => p.sizes))]
              .sort((a, b) => a - b)
              .map((n) => (
                <option key={n} value={n}>
                  {sizeName(n)}
                </option>
              ))}
          </select>
          <select
            aria-label="Цвет"
            value={f.color}
            onChange={(e) => update({ color: e.target.value })}
          >
            <option value="">Цвет</option>
            {[...new Set(products.map((p) => p.tone))].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Цена от"
            min="0"
            value={f.min}
            onChange={(e) => update({ min: e.target.value })}
          />
          <input
            type="number"
            min="0"
            placeholder="Цена до"
            value={f.max}
            onChange={(e) => update({ max: e.target.value })}
          />
          <label>
            <input
              type="checkbox"
              checked={f.stock}
              onChange={(e) => update({ stock: e.target.checked })}
            />{" "}
            В наличии
          </label>
          <button onClick={() => update(defaults)}>Сбросить ×</button>
        </div>
      )}
      {items.length ? (
        <Grid items={items} />
      ) : (
        <div className="empty">
          <h3>Ничего не найдено</h3>
          <button className="btn" onClick={() => update(defaults)}>
            Сбросить фильтры
          </button>
        </div>
      )}
    </section>
  );
}
export function Favorites() {
  const fav = useShop((s) => s.fav);
  return (
    <section className="wrap page">
      <h1>Избранное</h1>
      {fav.length ? (
        <>
          <p>
            Чтобы выбрать размер и добавить пару в корзину, откройте быстрый
            просмотр по значку глаза.
          </p>
          <Grid items={fav.map((i) => products[i])} />
        </>
      ) : (
        <div className="empty">
          <Heart size={48} />
          <h3>Здесь появятся любимые пары</h3>
          <Link className="btn" href="/catalog">
            В каталог ↗
          </Link>
        </div>
      )}
    </section>
  );
}
