"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import Lenis from "lenis";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useShop } from "@/store/shop";
import {
  products,
  url,
  money,
  number,
  photo,
  tg,
  manager,
} from "@/data/products";
import { sizeName } from "@/data/stock";
import { Buy } from "../product/Shop";
import { Cart } from "../cart/Cart";
const links = [
  ["Каталог", "/catalog"],
  ["О нас", "/about"],
  ["Отзывы", "/reviews"],
  ["Доставка", "/delivery"],
];
function Logo() {
  return (
    <Link className="logo" href="/">
      <img src="/logo/white.svg" alt="" />
      Street Bear
    </Link>
  );
}
function BackButton({ path, reset }: { path: string; reset: () => void }) {
  const router = useRouter();
  return (
    <button
      className="backLink"
      type="button"
      aria-label="Назад"
      title="Назад"
      onClick={() => {
        if (window.history.state?.streetBearFrom) router.back();
        else {
          reset();
          router.replace(
            path.startsWith("/product/")
              ? "/catalog"
              : path === "/checkout"
                ? "/cart"
                : "/",
          );
        }
      }}
    >
      <ArrowLeft size={20} />
      <span>Назад</span>
    </button>
  );
}
function Header() {
  const { cart, fav, open } = useShop();
  const last = useRef<string | null>(null);
  const path = usePathname(),
    [scroll, set] = useState(false),
    [hide, hidden] = useState(false);
  useEffect(() => {
    // Mark only entries reached through a link in this storefront.
    if (
      last.current &&
      last.current !== path &&
      !history.state?.streetBearPath
    ) {
      history.replaceState(
        {
          ...history.state,
          streetBearFrom: last.current,
          streetBearPath: path,
        },
        "",
      );
    } else if (!history.state?.streetBearPath) {
      history.replaceState({ ...history.state, streetBearPath: path }, "");
    }
    last.current = path;
    let prev = 0;
    hidden(false);
    function onScroll() {
      const y = window.scrollY;
      set(y > 34);
      if (Math.abs(y - prev) > 4) {
        hidden(y > 110 && prev < y);
        prev = y;
      }
    }
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);
  return (
    <header
      className={
        (path === "/" && !scroll ? "" : "solid ") +
        (path !== "/" ? "innerHeader" : hide ? "hide" : "")
      }
    >
      <div className="wrap">
        <div className="brandNav">
          {path !== "/" && (
            <BackButton
              path={path}
              reset={() => {
                last.current = null;
              }}
            />
          )}
          <Logo />
        </div>
        <nav>
          {links.map(([name, href]) => (
            <Link
              aria-current={path === href ? "page" : undefined}
              href={href}
              key={href}
            >
              {name}
            </Link>
          ))}
        </nav>
        <div className="icons">
          <button aria-label="Поиск" onClick={() => open("search")}>
            <Search />
          </button>
          <Link aria-label="Избранное" href="/favorites">
            <Heart />
            {fav.length > 0 && <sup>{fav.length}</sup>}
          </Link>
          <button
            aria-label="Корзина"
            onClick={() => open("cart")}
            className="bag"
          >
            <ShoppingBag />
            <span>Корзина</span>
            <motion.b
              key={cart.length}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              ({number(cart.reduce((a, x) => a + x.qty, 0))})
            </motion.b>
          </button>
          <button
            aria-label="Меню"
            className="hamburger"
            onClick={() => open("menu")}
          >
            <Menu />
          </button>
        </div>
      </div>
    </header>
  );
}
function SearchBox() {
  const [q, type] = useState("");
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replaceAll("ё", "е")
      .replace(/[^a-zа-я0-9]/g, "");
  const hits = products.filter(
    (p) =>
      norm(
        [p.brand, p.model, p.alias, p.color, p.tone, p.sku].join(" "),
      ).includes(norm(q)) ||
      q
        .trim()
        .split(/\s+/)
        .every((t) => norm(Object.values(p).join(" ")).includes(norm(t))),
  );
  return (
    <div className="searchbox wrap">
      <label>
        <Search />
        <input
          autoFocus
          aria-label="Запрос"
          value={q}
          placeholder="ЧТО ИЩЕМ?"
          onChange={(e) => type(e.target.value)}
        />
      </label>
      {hits.map((p) => (
        <Link href={url(p)} key={p.id}>
          <img alt={p.model} src={photo(p)} />
          <b>
            {p.brand} {p.model}
          </b>
          <span>{money(p.price)}</span>
          <ArrowUpRight />
        </Link>
      ))}
      {!hits.length && (
        <div className="empty">
          <h3>Ничего не найдено</h3>
          <Link href="/catalog" className="btn white">
            В каталог ↗
          </Link>
        </div>
      )}
    </div>
  );
}
function Overlay() {
  const { panel, open } = useShop(),
    ref = useRef<HTMLDialogElement>(null);
  const product = typeof panel === "number" ? products[panel] : null;
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    document.body.style.overflow = "hidden";
    el.querySelector("input")?.focus();
    return () => {
      el.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      className={
        panel === "cart"
          ? "side"
          : product || panel === "guide"
            ? "pop"
            : "overlay"
      }
      ref={ref}
      aria-label={panel === "cart" ? "Корзина" : "Меню сайта"}
      data-lenis-prevent
      onClick={(e) => {
        if (
          (e.target as HTMLElement).closest("a") ||
          (e.target === ref.current &&
            e.clientX < ref.current.getBoundingClientRect().left)
        )
          open(null);
      }}
      onCancel={() => open(null)}
    >
      <button className="close" aria-label="Закрыть" onClick={() => open(null)}>
        <X />
      </button>
      {panel === "cart" ? (
        <Cart drawer />
      ) : panel === "menu" ? (
        <div className="menu wrap">
          <Logo />
          {[
            ...links,
            ["Контакты", "/contacts"],
            ["Избранное", "/favorites"],
            ["Корзина", "/cart"],
          ].map(([n, h], i) => (
            <motion.div
              key={h}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.055 }}
            >
              <Link href={h}>
                {n}
                <ArrowUpRight />
              </Link>
            </motion.div>
          ))}
        </div>
      ) : panel === "search" ? (
        <SearchBox />
      ) : product ? (
        <>
          <img src={photo(product)} alt={product.model} />
          <h3>
            {product.brand} {product.model}
          </h3>
          <p>{money(product.price)}</p>
          <Buy p={product} quick />
          <Link className="underline" href={url(product)}>
            Смотреть модель ↗
          </Link>
        </>
      ) : (
        <>
          <h3>Размеры EU</h3>
          <p>
            Поставьте пятку к стене, отметьте конец самого длинного пальца и
            измерьте расстояние до стены. Повторите со второй стопой. Сообщите
            большее значение{" "}
            <a className="underline" href={manager}>
              менеджеру
            </a>{" "}
            для подбора пары.
          </p>
          <table>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <th>{p.brand}</th>
                  <td>{p.sizes.map(sizeName).join(" · ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            В таблице показаны размеры демонстрационной коллекции. Посадка
            зависит от модели.
          </p>
        </>
      )}
    </dialog>
  );
}
function Footer() {
  const open = useShop((s) => s.open);
  const sections = [
    [
      "Магазин",
      ...[links[0], ["Избранное", "/favorites"], ["Корзина", "/cart"]],
    ],
    ["Информация", ...links.slice(1), ["Возврат", "/delivery#returns"]],
    [
      "Контакты",
      ["Написать нам", "/contacts"],
      ["Telegram ↗", tg],
      ["Менеджер ↗", manager],
    ],
    [
      "Дополнительно",
      ["Конфиденциальность", "/privacy"],
      ["Соглашение", "/terms"],
    ],
  ] as [string, ...string[][]][];
  return (
    <footer>
      <div className="wrap">
        <div className="row">
          <Logo />
          <button
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              })
            }
          >
            Наверх <ArrowUp />
          </button>
        </div>
        <div className="footLinks">
          {sections.map(([title, ...items], i) => (
            <div key={title}>
              <b>{title}</b>
              {items.map(([name, href]) => (
                <Link key={name} href={href}>
                  {name}
                </Link>
              ))}
              {i === 3 && (
                <button onClick={() => open("guide")}>Таблица размеров</button>
              )}
            </div>
          ))}
        </div>
        <div className="footWord">STREET BEAR</div>
        <small>
          Демо-витрина · Цены и наличие условные · Заказы не отправляются
        </small>
      </div>
    </footer>
  );
}
function Loader() {
  const [progress, set] = useState(0),
    [hide, hidden] = useState(false);
  useEffect(() => {
    if (
      sessionStorage.getItem("intro") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      hidden(true);
      return;
    }
    let live = true,
      n = 0;
    const jobs = [
      document.fonts.ready,
      ...Array.from(
        document.querySelectorAll<HTMLImageElement>("header img,.mainShoe"),
      ).map((img) => img.decode().catch(() => {})),
    ];
    jobs.forEach((job) =>
      job.then(() => {
        if (live) {
          set(Math.round((++n / jobs.length) * 100));
          if (n === jobs.length) sessionStorage.setItem("intro", "1");
        }
      }),
    );
    return () => {
      live = false;
    };
  }, []);
  if (hide) return null;
  return (
    <div
      className={"loader " + (progress === 100 ? "done" : "")}
      onTransitionEnd={(e) => {
        if (progress === 100 && e.propertyName === "transform") hidden(true);
      }}
    >
      <i />
      <i />
      <div>
        <div className="loaderMark">
          <svg aria-hidden="true" viewBox="0 0 64 54">
            <path
              fillRule="evenodd"
              pathLength="1"
              d="M32 4 43 6 50 1 59 3 64 11 59 21 60 33 51 44 39 53H25L13 44 4 33 5 21 0 11 5 3 14 1 21 6ZM6 10l5 6 6-7-6-3Zm52 0-5 6-6-7 6-3ZM12 19l8 10 8-2Zm40 0-8 10-8-2ZM20 41l7-10h10l7 10-6 7-5-3v-4l5-5H26l5 5v4l-5 3Z"
            />
          </svg>
          <span>STREET BEAR</span>
        </div>
        <div>
          <div style={{ width: progress + "%" }} />
        </div>
      </div>
      <small>{String(progress).padStart(3, "0")}%</small>
    </div>
  );
}
// Telegram reports the system and app control insets separately.
type MiniApp = {
  isFullscreen?: boolean;
  safeAreaInset?: { top: number };
  contentSafeAreaInset?: { top: number };
  onEvent?: (event: string, handler: () => void) => void;
  offEvent?: (event: string, handler: () => void) => void;
};
function TelegramInsets() {
  const [loadSdk, setLoadSdk] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useLayoutEffect(() => {
    const host = window as Window & {
      Telegram?: { WebApp?: MiniApp };
      TelegramWebviewProxy?: unknown;
      webkit?: { messageHandlers?: { performAction?: unknown } };
    };
    const app = host.Telegram?.WebApp;
    const mini = !!(
      app ||
      host.TelegramWebviewProxy ||
      host.webkit?.messageHandlers?.performAction ||
      /(?:^|[?#&])tgWebApp(?:Platform|Data|Version)=/.test(location.hash)
    );
    const ua = navigator.userAgent;
    const iosWebView =
      /iPhone|iPad|iPod/i.test(ua) &&
      /AppleWebKit/i.test(ua) &&
      !/Safari/i.test(ua) &&
      !matchMedia("(display-mode: standalone)").matches;
    if (!mini && !/Telegram/i.test(ua) && !iosWebView) return;
    if (mini && !app) setLoadSdk(true);
    const root = document.documentElement;
    function update() {
      // Leave space for the floating close/menu bar until the host sends its insets.
      const content = app?.contentSafeAreaInset?.top ?? 0;
      const system = app?.safeAreaInset?.top ?? 0;
      const measured =
        content > 0 ||
        (app?.isFullscreen === false && !!app.contentSafeAreaInset);
      root.dataset.insetMode = measured ? "measured" : "overlay";
      root.style.setProperty("--host-system-top", system + "px");
      root.style.setProperty("--host-controls-top", content + "px");
    }
    const events = [
      "safeAreaChanged",
      "contentSafeAreaChanged",
      "fullscreenChanged",
      "viewportChanged",
    ];
    update();
    events.forEach((event) => app?.onEvent?.(event, update));
    return () => {
      events.forEach((event) => app?.offEvent?.(event, update));
      delete root.dataset.insetMode;
      root.style.removeProperty("--host-system-top");
      root.style.removeProperty("--host-controls-top");
    };
  }, [loaded]);
  return loadSdk ? (
    <Script
      src="https://telegram.org/js/telegram-web-app.js?65"
      onReady={() => setLoaded(true)}
    />
  ) : null;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    { panel, open } = useShop();
  const scroller = useRef<Lenis | null>(null);
  const previous = useRef(path);
  const historyTarget = useRef<string | null>(null);
  useLayoutEffect(() => {
    function onPop() {
      historyTarget.current =
        location.pathname === previous.current ? null : location.pathname;
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useLayoutEffect(() => {
    if (previous.current === path) return;
    const restore = historyTarget.current === path;
    previous.current = path;
    historyTarget.current = null;
    // Product links always start at the gallery. History and anchors keep native restoration.
    if (
      !restore &&
      path.startsWith("/product/") &&
      !document.getElementById(location.hash.slice(1))
    ) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    // Cancel any wheel animation that still targets the previous page.
    scroller.current?.reset();
  }, [path]);
  useEffect(() => {
    useShop.persist.rehydrate();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      autoRaf: true,
      anchors: true,
      lerp: 0.14,
      prevent: (el) => el.tagName === "DIALOG" || !!el.closest(".gallery.full"),
    });
    lenis.on("scroll", ScrollTrigger.update);
    scroller.current = lenis;
    return () => {
      scroller.current = null;
      lenis.destroy();
    };
  }, []);
  useEffect(() => {
    open(null);
    const t = setTimeout(() => ScrollTrigger.refresh(), 160);
    return () => clearTimeout(t);
  }, [path, open]);
  return (
    <MotionConfig reducedMotion="user">
      <TelegramInsets />
      <Header />
      <Loader />
      <main key={path}>{children}</main>
      <Footer />
      {panel !== null && <Overlay key={panel} />}
    </MotionConfig>
  );
}
