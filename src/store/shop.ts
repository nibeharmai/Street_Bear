"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { products } from "@/data/products";
import { available } from "@/data/stock";
export type Line = { id: number; size: number; qty: number };
export const total = (cart: Line[]) =>
  cart.reduce((a, b) => a + b.qty * products[b.id].price, 0);
export type Panel = "menu" | "search" | "cart" | "guide" | number | null;
type State = {
  cart: Line[];
  fav: number[];
  panel: Panel;
  open: (p: Panel) => void;
  save: (id: number) => void;
  add: (id: number, size: number) => void;
  edit: (l: Line, qty: number, size?: number) => void;
  clear: () => void;
};
function combine(cart: Line[], id: number, size: number, qty: number) {
  const old = cart.find((x) => x.id === id && x.size === size);
  return old
    ? cart.map((x) => (x === old ? { ...x, qty: x.qty + qty } : x))
    : [...cart, { id, size, qty }];
}
export const useShop = create<State>()(
  persist(
    (set) => ({
      cart: [],
      fav: [],
      panel: null,
      open: (panel) => set({ panel }),
      save: (id) =>
        set((s) => ({
          fav: s.fav.includes(id)
            ? s.fav.filter((x) => x !== id)
            : [...s.fav, id],
        })),
      add: (id, size) =>
        available(id, size) &&
        set((s) => ({ panel: "cart", cart: combine(s.cart, id, size, 1) })),
      edit: (l, qty, size = l.size) =>
        set((s) => {
          if (size === l.size)
            return {
              cart:
                qty <= 0
                  ? s.cart.filter((x) => x !== l)
                  : s.cart.map((x) => (x === l ? { ...x, qty } : x)),
            };
          return available(l.id, size)
            ? {
                cart: combine(
                  s.cart.filter((x) => x !== l),
                  l.id,
                  size,
                  qty,
                ),
              }
            : {};
        }),
      clear: () => set({ cart: [] }),
    }),
    {
      name: "street-bear-1",
      skipHydration: true,
      partialize: (s) => ({ cart: s.cart, fav: s.fav }),
    },
  ),
);
