"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { motion } from "motion/react";
import {
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Plus,
  Minus,
  X,
  ArrowLeft,
  ArrowRight,
  Box,
} from "lucide-react";
import { Product, photo, number } from "@/data/products";
import { useShop } from "@/store/shop";
const Scene = dynamic(() => import("../three/Scene"), { ssr: false });
export function Gallery({ p }: { p: Product }) {
  const [touch, control] = useState(false);
  const [pic, set] = useState(-1),
    [full, toggle] = useState(false),
    [ready, ok] = useState(false),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0),
    [auto, spin] = useState(false),
    [angle, view] = useState(""),
    [split, open] = useState(false),
    [info, hint] = useState(""),
    [zoom, setZoom] = useState(1);
  const box = useRef<HTMLDivElement>(null),
    start = useRef(0),
    panel = useShop((s) => s.panel);
  const model = pic === -1;
  useEffect(() => {
    const saved = sessionStorage.getItem("sb-origin");
    if (!saved) return;
    sessionStorage.removeItem("sb-origin");
    const from = JSON.parse(saved);
    if (p.slug !== from.slug || Date.now() - from.time > 3500) return;
    const frame = requestAnimationFrame(() => {
      const to = box.current?.querySelector(".stage")?.getBoundingClientRect();
      if (!to) return;
      const ghost = document.createElement("img");
      ghost.src = photo(p);
      ghost.alt = "";
      Object.assign(ghost.style, {
        position: "fixed",
        left: "0",
        top: "0",
        zIndex: 25,
        pointerEvents: "none",
        objectFit: "contain",
        background: "#f4f4f4",
      });
      document.body.appendChild(ghost);
      const rect = (r: DOMRect) => ({
        transform: "translate(" + r.x + "px," + r.y + "px)",
        width: r.width + "px",
        height: r.height + "px",
      });
      const anim = ghost.animate(
        [
          { ...rect(from), opacity: 1 },
          { ...rect(to), opacity: 1, offset: 0.74 },
          { ...rect(to), opacity: 0 },
        ],
        { duration: 660, easing: "cubic-bezier(.16,.68,.26,1)" },
      );
      anim.onfinish = () => ghost.remove();
    });
    return () => cancelAnimationFrame(frame);
  }, [p]);
  function change(i: number) {
    if (i === pic) return;
    spin(false);
    if (i === -1 && failed) {
      fail(false);
      retry((n) => n + 1);
      ok(false);
      view("");
      open(false);
    }
    set(i);
    setZoom(1);
    hint("");
  }
  function step(dir: number) {
    change((Math.max(0, pic) + dir + 5) % 5);
  }
  useEffect(() => {
    if (full) {
      document.body.style.overflow = "hidden";
      box.current?.focus();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [full]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (panel !== null) return;
      if (e.key === "Escape") toggle(false);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "Tab" && full) {
        let buttons = box.current!.querySelectorAll("button:not(:disabled)"),
          first = buttons[0] as HTMLElement,
          last = buttons[buttons.length - 1] as HTMLElement;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const camera = (s: string) => view(s + ":" + Date.now());
  return (
    <div
      className={"gallery " + (full ? "full" : "")}
      ref={box}
      tabIndex={-1}
      role={full ? "dialog" : "region"}
      aria-label="Галерея"
      aria-modal={full || undefined}
      data-lenis-prevent={full || zoom > 1 ? true : undefined}
    >
      <div
        className={
          (touch || full ? "touchActive " : "") +
          "stage " +
          (model && [0, 2, 3].includes(p.id) ? "dark" : "")
        }
        style={{ background: model ? p.bg : "#f4f4f4" }}
        data-ready={ready && model}
        data-mode={model ? "3d" : "photo"}
      >
        <div className="toolrow">
          <div>
            {full && (
              <button
                className="backFull"
                aria-label="Назад"
                onClick={() => toggle(false)}
              >
                <ArrowLeft />
                <span>Назад</span>
              </button>
            )}
            <button
              title={failed ? "Повторить загрузку 3D" : "Интерактивная модель"}
              aria-pressed={model}
              onClick={() => {
                control(true);
                change(-1);
              }}
            >
              <Box size={17} />
              3D обзор
            </button>
            <button
              aria-pressed={!model}
              onClick={() => change(Math.max(pic, 0))}
            >
              Фото
            </button>
          </div>
          <button
            aria-label={full ? "Закрыть" : "На весь экран"}
            onClick={() => toggle(!full)}
          >
            {full ? <X /> : <Maximize />}
          </button>
        </div>
        {!failed && (
          <Scene
            key={attempt}
            p={p}
            active={model}
            ready={() => ok(true)}
            failed={() => {
              ok(false);
              fail(true);
              set((i) => (i < 0 ? 0 : i));
              spin(false);
              view("");
              open(false);
              hint("");
            }}
            auto={auto}
            angle={angle}
            split={split}
            info={hint}
            stop={() => spin(false)}
          />
        )}
        {model ? (
          <>
            {!ready && <img className="pending" src={photo(p)} alt={p.model} />}
            <div className="modelTools">
              {info && (
                <button className="part" onClick={() => hint("")}>
                  {info} ×
                </button>
              )}
              {p.id === 2 && (
                <button className="part" onClick={() => open(!split)}>
                  {split ? "Собрать модель" : "Изучить конструкцию"}
                </button>
              )}
              <span className="desktopHint">
                Потяните, чтобы повернуть модель
              </span>
              {!full && (
                <button className="touchToggle" onClick={() => control(!touch)}>
                  {touch ? "Завершить вращение" : "Вращать пальцем"}
                </button>
              )}
              <div>
                {["Сбоку", "Сверху", "Сзади", "Подошва"].map((s) => (
                  <button key={s} onClick={() => camera(s)}>
                    {s}
                  </button>
                ))}
                <button
                  aria-label="Сбросить"
                  onClick={() => {
                    camera("reset");
                    open(false);
                  }}
                >
                  <RotateCcw />
                </button>
                <button
                  aria-label="Автоповорот"
                  aria-pressed={auto}
                  onClick={() => spin(!auto)}
                >
                  {auto ? <Pause /> : <Play />}
                </button>
                <button aria-label="Приблизить" onClick={() => camera("+")}>
                  <Plus />
                </button>
                <button aria-label="Отдалить" onClick={() => camera("-")}>
                  <Minus />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div
            className="photoframe"
            onTouchStart={(e) =>
              (start.current =
                e.touches.length === 1 ? e.touches[0].clientX : NaN)
            }
            onTouchEnd={(e) => {
              const d = start.current - e.changedTouches[0].clientX;
              if (zoom === 1 && Math.abs(d) > 45) step(Math.sign(d));
            }}
          >
            <TransformWrapper
              key={pic}
              maxScale={4}
              onTransform={(_, state) => setZoom(state.scale)}
            >
              {({ zoomIn, zoomOut }) => (
                <>
                  <TransformComponent
                    wrapperStyle={{ width: "100%", height: "100%" }}
                    contentStyle={{ width: "100%", height: "100%" }}
                  >
                    <motion.img
                      key={pic}
                      initial={{ opacity: 0.3, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      src={photo(p, pic)}
                      alt={
                        p.model +
                        " — " +
                        [
                          "сбоку",
                          "три четверти",
                          "сверху",
                          "пятка",
                          "на ногах",
                        ][pic]
                      }
                    />
                  </TransformComponent>
                  <div className="modelTools">
                    <div>
                      <button
                        aria-label="Предыдущее фото"
                        onClick={() => step(-1)}
                      >
                        <ArrowLeft />
                      </button>
                      <small>{number(pic + 1)} / 05</small>
                      <button aria-label="Далее" onClick={() => step(1)}>
                        <ArrowRight />
                      </button>
                      <button
                        aria-label="Увеличить фото"
                        onClick={() => zoomIn()}
                      >
                        <Plus />
                      </button>
                      <button
                        aria-label="Уменьшить фото"
                        onClick={() => zoomOut()}
                      >
                        <Minus />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </TransformWrapper>
          </div>
        )}
      </div>
      <div className="thumbs">
        {[0, 1, 2, 3, 4].map((i) => (
          <button aria-pressed={pic === i} key={i} onClick={() => change(i)}>
            <img alt={"Фото " + (i + 1)} src={photo(p, i)} />
          </button>
        ))}
      </div>
      <small className="note">
        {failed && (
          <span role="status">
            Не удалось открыть 3D.{" "}
            <button className="underline" onClick={() => change(-1)}>
              Попробовать ещё раз
            </button>{" "}
            ·{" "}
          </span>
        )}
        Концептуальная 3D-модель и AI-иллюстрации. Детали могут отличаться.
      </small>
    </div>
  );
}
