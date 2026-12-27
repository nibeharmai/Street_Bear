"use client";
import { Minus, Plus, Trash2, Heart, ShoppingBag } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { useShop, total } from "@/store/shop";
import { products, url, money, photo } from "@/data/products";
import { sizeName, available } from "@/data/stock";
export function Cart({
  drawer = false,
  summary = false,
}: {
  drawer?: boolean;
  summary?: boolean;
}) {
  const { cart, edit, clear, save, fav, open } = useShop(),
    sum = total(cart);
  return (
    <div className={drawer ? "drawer" : summary ? "summary" : "page wrap cart"}>
      {!summary && <h1>Корзина</h1>}
      {cart.length ? (
        <>
          <div className="lines">
            <AnimatePresence initial={false}>
              {cart.map((l) => {
                const { id, size, qty } = l,
                  p = products[id];
                return (
                  <motion.div
                    className="line"
                    key={id + "-" + size}
                    exit={{ opacity: 0, x: 20 }}
                    layout
                  >
                    <Link href={url(p)}>
                      <img src={photo(p)} alt={p.model} />
                    </Link>
                    <div>
                      <Link href={url(p)}>
                        <b>
                          {p.brand} {p.model}
                        </b>
                      </Link>
                      {summary ? (
                        <p>
                          {sizeName(size)} EU · {qty} шт.
                        </p>
                      ) : (
                        <div className="adjust">
                          <select
                            aria-label="Размер в корзине"
                            value={size}
                            onChange={(e) =>
                              edit(l, qty, Number(e.target.value))
                            }
                          >
                            {p.sizes.map((n) => (
                              <option
                                key={n}
                                disabled={!available(id, n)}
                                value={n}
                              >
                                {sizeName(n)} EU
                              </option>
                            ))}
                          </select>
                          <div>
                            <button
                              aria-label="Уменьшить"
                              disabled={qty === 1}
                              onClick={() => edit(l, qty - 1)}
                            >
                              <Minus size={16} />
                            </button>
                            {qty}
                            <button
                              aria-label="Увеличить"
                              onClick={() => edit(l, qty + 1)}
                            >
                              <Plus size={16} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="lineEnd">
                      <b>{money(p.price * qty)}</b>
                      {!summary && (
                        <div>
                          <button
                            aria-label="Перенести в избранное"
                            onClick={() => {
                              if (!fav.includes(id)) save(id);
                              edit(l, 0);
                            }}
                          >
                            <Heart size={18} />
                          </button>
                          <button
                            aria-label="Удалить"
                            onClick={() => edit(l, 0)}
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {!summary && (
              <button className="underline" onClick={clear}>
                Очистить корзину
              </button>
            )}
          </div>
          <div className="totals">
            {summary && (
              <div className="row">
                <span>Доставка</span>
                <span>По согласованию</span>
              </div>
            )}
            <div className="row">
              <strong>Итого за товары</strong>
              <motion.strong
                key={sum}
                initial={{ opacity: 0.3 }}
                animate={{ opacity: 1 }}
              >
                {money(sum)}
              </motion.strong>
            </div>
            {!summary && (
              <>
                <Link className="btn" href="/checkout">
                  Оформить заказ ↗
                </Link>
                <div className="row">
                  <Link onClick={() => open(null)} href="/catalog">
                    Продолжить покупки
                  </Link>
                  {drawer && <Link href="/cart">В корзину ↗</Link>}
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="empty">
          <ShoppingBag size={48} />
          <h3>В корзине пока пусто</h3>
          <p>Возможно, твоя следующая пара уже ждёт тебя</p>
          <Link className="btn" href="/catalog" onClick={() => open(null)}>
            Перейти в каталог ↗
          </Link>
        </div>
      )}
    </div>
  );
}
