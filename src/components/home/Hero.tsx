"use client";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowDown,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Orbit,
} from "lucide-react";
import { products, number, money, url, photo } from "@/data/products";
import Link from "next/link";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useShop } from "@/store/shop";
const Scene = dynamic(() => import("../three/Scene"), { ssr: false });
export function Hero() {
  const [paused, pause] = useState(false);
  const [i, set] = useState(0),
    [dir, direction] = useState(1),
    [active, turn] = useState(false),
    [ready, ok] = useState(false),
    [failed, fail] = useState(false),
    [scrolling, scroll] = useState(false);
  const p = products[i],
    hero = useRef<HTMLElement>(null),
    start = useRef(0),
    panel = useShop((s) => s.panel);
  function go(n: number) {
    if (n === i) return;
    direction(n < i ? -1 : 1);
    turn(false);
    pause(false);
    ok(false);
    fail(false);
    set((n + 6) % 6);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (panel !== null || window.scrollY > innerHeight) return;
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
      if (e.key === "Escape") turn(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: hero.current,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (self) => scroll(self.progress > 0.15),
        },
      });
      tl.to(".display", { scale: 1.23, opacity: 0, duration: 0.72 }, 0)
        .to(".heroUi", { opacity: 0, y: 30, duration: 0.45 }, 0)
        .to(".heroIn", { backgroundColor: "#f6f6f6", duration: 0.9 }, 0.12)
        .to(
          ".shoeAxis",
          { xPercent: 32, scale: 1.09, rotation: -14, duration: 1 },
          0,
        )
        .fromTo(
          ".heroCopy",
          { y: 90, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.42 },
          0.56,
        );
    }, hero);
    return () => ctx.revert();
  }, []);
  useEffect(() => {
    if (!active && !scrolling) ok(false);
  }, [active, scrolling]);
  const live = (active || scrolling) && ready && !failed;
  return (
    <section
      className="hero"
      ref={hero}
      onPointerMove={(e) => {
        if (
          e.pointerType !== "mouse" ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        hero.current?.style.setProperty(
          "--dx",
          (e.clientX / window.innerWidth - 0.5).toFixed(3),
        );
        hero.current?.style.setProperty(
          "--dy",
          (e.clientY / innerHeight - 0.5).toFixed(3),
        );
      }}
      onTouchStart={(e) => (start.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (active) return;
        let dx = start.current - e.changedTouches[0].clientX;
        if (Math.abs(dx) > 55) go(i - Math.sign(dx));
      }}
    >
      <div className="heroIn">
        <h1 className="display" aria-label="Street Bear">
          <span>STREET</span>
          <span>BEAR</span>
        </h1>
        <div className="heroCopy">
          <small>[ STREET BEAR ]</small>
          <p>
            Шесть силуэтов.
            <br />
            Один город.
          </p>
        </div>
        <div className="shoeAxis">
          <AnimatePresence custom={dir}>
            <motion.div
              key={i}
              className="shoe"
              custom={dir}
              variants={{
                in: (d: number) => ({
                  x: d * 270,
                  opacity: 0,
                  scale: 0.72,
                  rotate: 12 * d,
                }),
                out: (d: number) => ({
                  x: -d * 280,
                  opacity: 0,
                  scale: 0.7,
                  rotate: -18 * d,
                }),
              }}
              initial="in"
              animate={{ x: 0, opacity: 1, scale: 1, rotate: 0 }}
              exit="out"
              transition={{ duration: 0.72, ease: [0.22, 0.72, 0.24, 1] }}
            >
              <button
                className="float"
                style={{ opacity: live ? 0 : 1 }}
                aria-label="Вращать в 3D"
                onClick={() => {
                  if (failed) location.assign(url(p));
                  else turn(true);
                }}
              >
                <img
                  className="mainShoe"
                  fetchPriority="high"
                  src={i ? "/images/" + i + ".webp" : "/images/air.webp"}
                  alt={p.brand + " " + p.model}
                  onError={(e) => {
                    e.currentTarget.src = photo(p);
                  }}
                />
              </button>
              {(active || scrolling) && !failed && (
                <div
                  className="heroScene"
                  style={{
                    opacity: live ? 1 : 0,
                    pointerEvents: live && active ? "auto" : "none",
                  }}
                >
                  <Scene
                    key={i}
                    p={p}
                    hero
                    auto={active && !paused}
                    stop={() => pause(true)}
                    ready={() => ok(true)}
                    failed={() => fail(true)}
                  />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="heroUi" inert={scrolling}>
          <button
            className="round prev"
            aria-label="Предыдущая модель"
            onClick={() => go(i - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            className="round next"
            aria-label="Следующая модель"
            onClick={() => go(i + 1)}
          >
            <ArrowRight />
          </button>
          <div className="heroInfo">
            <div className="counter">
              <span>{number(i + 1)}</span>
              <div>
                {products.map((item, k) => (
                  <button
                    key={k}
                    aria-label={
                      number(k + 1) + " " + item.brand + " " + item.model
                    }
                    title={
                      number(k + 1) + " · " + item.brand + " " + item.model
                    }
                    data-index={number(k + 1)}
                    aria-current={k === i}
                    onClick={() => go(k)}
                  />
                ))}
              </div>
              <span>06</span>
            </div>
            <motion.div
              className="heroText"
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h2>
                {p.brand} {p.model}
              </h2>
              <small>{i ? p.color : "Triple White"}</small>
              <strong>{money(p.price)}</strong>
            </motion.div>
          </div>
          <a className="scroll" href="#about">
            Листай вниз <ArrowDown size={20} />
          </a>
          <div className="heroRight">
            {!failed && (
              <button
                className="orbit"
                onClick={() => {
                  pause(false);
                  turn(!active);
                }}
              >
                <Orbit size={19} />
                {active
                  ? ready
                    ? "Вернуть ракурс"
                    : "Загрузка 3D…"
                  : "3D обзор"}
              </button>
            )}
            <Link className="btn white" href={url(p)}>
              Смотреть модель <ArrowUpRight />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
