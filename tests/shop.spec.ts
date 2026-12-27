import { test, expect, Page, webkit, devices } from "@playwright/test";
import { products, url, photo } from "../src/data/products";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function ready(page: Page) {
  await expect(page.locator(".loader")).toHaveCount(0);
}
const clean = (page: Page) => {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  return problems;
};
test("Две пары, 34 980 ₽ и тестовый заказ", async ({ page }) => {
  const errors = clean(page);
  await page.goto("/");
  await ready(page);
  await button(page, "03 New Balance 9060").click();
  await page.locator(".heroRight a").click();
  await expect(page).toHaveURL(/new-balance-9060/);
  await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true");
  const area = page.locator("canvas");
  let rect = (await area.boundingBox())!;
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 140, y - 60, { steps: 6 });
  await page.mouse.up();
  await button(page, "Изучить конструкцию").click();
  await button(page, "Собрать модель").click();
  for (const name of [
    "Сбоку",
    "Сверху",
    "Подошва",
    "Приблизить",
    "Отдалить",
    "Сбросить",
    "Автоповорот",
    "На весь экран",
  ])
    await button(page, name).click();
  await expect(page.locator(".gallery")).toHaveClass(/full/);
  await page.keyboard.press("Escape");
  for (let i = 0; i < 5; i++) {
    await page.locator(".thumbs button").nth(i).click();
    await expect(page.locator(".photoframe img")).toHaveAttribute(
      "src",
      photo(products[2], i),
    );
  }
  await button(page, "Увеличить фото").click();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".photoframe img")).toHaveAttribute(
    "src",
    photo(products[2]),
  );
  await page.locator(".buy .btn").click();
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await button(page, "42").click();
  await page.locator(".buy .btn").click();
  await page.getByText("Продолжить покупки").click();
  await expect(page).toHaveURL(/catalog/);
  await page.locator(".card .imageBox a").first().click();
  await button(page, "43").click();
  await page.locator(".buy .btn").click();
  await expect(page.locator(".totals")).toContainText("34 980 ₽");
  await page.locator("dialog").getByText("В корзину ↗").click();
  await expect(page).toHaveURL(/\/cart$/);
  await page.reload();
  await expect(page.locator(".totals")).toContainText("34 980 ₽");
  await button(page, "Увеличить").first().click();
  await expect(page.locator(".totals")).toContainText("54 970 ₽");
  await button(page, "Уменьшить").first().click();
  await button(page, "Удалить").last().click();
  await expect(page.locator(".totals")).toContainText("19 990 ₽");
  await page.locator(".totals .btn").click();
  await page.locator("form .btn").click();
  await expect(page.locator("main").getByRole("alert")).toHaveCount(7);
  for (const [i, t] of [
    "Тест",
    "Пример",
    "+79990000000",
    "test@example.org",
    "Москва",
    "Улица 1",
    "101000",
  ].entries())
    await page.locator("form input").nth(i).fill(t);
  await page.locator("form .btn").click();
  await expect(page.locator("main")).toContainText(
    "Заказ не отправлен продавцу",
  );
  expect(errors).toEqual([]);
});
test("Каталог, быстрый просмотр, избранное и поиск", async ({ page }) => {
  const errors = clean(page);
  await page.goto("/catalog");
  await ready(page);
  await expect(page.locator(".card")).toHaveCount(6);
  await button(page, "Vans").click();
  await expect(page.locator(".card")).toHaveCount(1);
  await button(page, "Все").click();
  await page.getByLabel("Сортировка").selectOption("asc");
  await expect(page.locator(".card").first()).toContainText("Converse");
  await button(page, "Фильтры").click();
  await page.getByLabel("Цвет").selectOption("Серый");
  await expect(page.locator(".card")).toHaveCount(1);
  await button(page, "В избранное").click();
  await page.reload();
  await expect(button(page, "Убрать из избранного")).toBeVisible();
  await page.locator(".icons a").click();
  await button(page, "Быстрый просмотр").click();
  await button(page, "42").click();
  await page.locator(".buy .btn").click();
  await expect(page.locator(".drawer")).toContainText("19 990 ₽");
  await page.keyboard.press("Escape");
  await button(page, "Поиск").click();
  for (const [i, q] of [
    "найк",
    "Адидас",
    "нью баланс",
    "асикс",
    "конверс",
    "ванс",
  ].entries()) {
    await page.getByLabel("Запрос").fill(q);
    await expect(page.locator(".searchbox>a")).toHaveAttribute(
      "href",
      url(products[i]),
    );
  }
  await page.getByLabel("Запрос").fill("000000");
  await expect(page.locator(".searchbox")).toContainText("Ничего не найдено");
  expect(errors).toEqual([]);
});
test("Страницы, ресурсы, 404 и отключённый API", async ({ request }) => {
  for (const path of [
    "/",
    "/about",
    "/delivery",
    "/contacts",
    "/reviews",
    "/catalog",
    "/cart",
    "/checkout",
    "/favorites",
    "/privacy",
    "/terms",
    "/robots.txt",
    "/sitemap.xml",
    "/logo/white.svg",
    ...products.map(url),
  ])
    expect((await request.get(path)).status(), path).toBe(200);
  for (const p of products) {
    const set = new Set();
    for (let i = 0; i < 5; i++) {
      let r = await request.get(photo(p, i));
      expect(r.ok()).toBeTruthy();
      set.add((await r.body()).toString("base64"));
    }
    expect(set.size).toBe(5);
    expect(
      (await (await request.get("/models/" + p.slug + ".glb")).body())
        .subarray(0, 4)
        .toString(),
    ).toBe("glTF");
  }
  expect((await request.get("/missing")).status()).toBe(404);
  expect((await request.post("/api/orders", { data: {} })).status()).toBe(503);
});
test("Адаптивность и меню", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  for (let width of [320, 375, 390, 430, 768, 1024, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: width > 900 ? 960 : 800 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      String(width),
    ).toBe(width);
  }
  await page.setViewportSize({ width: 375, height: 760 });
  await button(page, "Меню").click();
  await page.locator(".menu").getByText("Каталог").click();
  await expect(page).toHaveURL(/catalog/);
});
test("Шесть WebGL-сцен", async ({ page }) => {
  const errors = clean(page);
  await page.setViewportSize({ width: 1040, height: 820 });
  for (const p of products) {
    await page.goto(url(p));
    await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true");
    await expect(page.locator("canvas")).toBeVisible();
    await button(page, "Сбоку").click();
    await page.waitForTimeout(500);
    await page
      .locator(".stage")
      .screenshot({ path: "test-results/" + p.slug + ".jpg" });
    await button(page, "Подошва").click();
    await page.waitForTimeout(280);
  }
  expect(errors).toEqual([]);
});
test("WebKit и мобильный Chromium", async ({ browser, baseURL }) => {
  const safari = await webkit.launch();
  for (const [engine, device] of [
    [safari, "iPhone 13"],
    [browser, "Pixel 5"],
  ] as const) {
    const page = await engine.newPage({ ...devices[device], baseURL });
    await page.goto("/");
    await ready(page);
    await button(page, "Меню").tap();
    await page.locator(".menu").getByText("Каталог").tap();
    await expect(page.locator(".card")).toHaveCount(6);
    await page.close();
  }
  await safari.close();
});
test("Размеры, объединение позиций и очистка", async ({ page }) => {
  await page.goto("/catalog");
  await ready(page);
  for (const size of [42, 43, 43]) {
    await button(page, "Быстрый просмотр").first().click();
    await button(page, String(size)).click();
    await page.locator(".buy .btn").click();
    await expect(page.locator(".drawer")).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await page.goto("/cart");
  await ready(page);
  await expect(page.locator(".line")).toHaveCount(2);
  await expect(page.locator(".totals")).toContainText("44 970 ₽");
  await page.locator(".line select").first().selectOption("43");
  await expect(page.locator(".line")).toHaveCount(1);
  await expect(page.locator(".totals")).toContainText("44 970 ₽");
  await button(page, "Перенести в избранное").click();
  await expect(page.locator("main")).toContainText("В корзине пока пусто");
  await page.goto("/favorites");
  await expect(page.locator(".card")).toHaveCount(1);
});
test("Переключение главного экрана и интерактивный режим", async ({ page }) => {
  const errors = clean(page);
  await page.goto("/");
  await ready(page);
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".heroText")).toContainText("Adidas");
  await button(page, "Предыдущая модель").click();
  await button(page, "3D обзор").click();
  await expect(button(page, "Вернуть ракурс")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".heroScene")).toHaveCount(0);
  await page.locator(".scroll").click();
  await expect(page.locator("#about")).toBeInViewport();
  expect(errors).toEqual([]);
});
test("Упрощённое движение, мобильная покупка и запасная галерея", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    ...devices["Pixel 5"],
    baseURL,
    reducedMotion: "reduce",
  });
  await page.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    }),
  );
  await page.goto("/product/nike-air-force-1");
  await expect(page.locator(".photoframe img")).toBeVisible();
  await button(page, "43").tap();
  await page.locator(".fixedBuy .btn").tap();
  await expect(page.locator(".drawer")).toContainText("14 990 ₽");
  await button(page, "Очистить корзину").tap();
  await expect(page.locator(".drawer")).toContainText("В корзине пока пусто");
  await page.close();
});
test("Фото и 3D сохраняют сцену и ракурс, возврат работает в обоих режимах", async ({
  page,
}) => {
  const errors = clean(page);
  await page.goto("/catalog");
  await ready(page);
  await button(page, "Nike").click();
  await page.locator(".card .imageBox a").first().click();
  const stage = page.locator(".stage");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await button(page, "Сзади").click();
  const canvas = await stage.locator("canvas").elementHandle();
  for (const i of [0, 2, 4]) {
    if (i === 2) await button(page, "На весь экран").click();
    await button(page, "Фото").click();
    await page.locator(".thumbs button").nth(i).click();
    await page.waitForTimeout(700);
    await expect(page.locator(".photoframe img")).toHaveAttribute(
      "src",
      photo(products[0], i),
    );
    await expect(button(page, "3D обзор")).toBeEnabled();
    await button(page, "3D обзор").click();
    await expect(stage).toHaveAttribute("data-ready", "true");
    await expect(page.locator("canvas")).toBeVisible();
    expect(
      await canvas!.evaluate(
        (el) => el === document.querySelector(".gallery canvas"),
      ),
    ).toBeTruthy();
    if (i === 2) await page.locator(".backFull").click();
  }
  await page.locator("header .backLink").click();
  await expect(page).toHaveURL(/\/catalog$/);
  await expect(page.locator(".card")).toHaveCount(1);
  expect(errors).toEqual([]);
});
test("Прямая ссылка, потеря WebGL и повторное открытие", async ({ page }) => {
  await page.goto("/product/nike-air-force-1");
  await ready(page);
  const stage = page.locator(".stage");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await stage.locator("canvas").evaluate((canvas) => {
    const ctx = (canvas as HTMLCanvasElement).getContext("webgl2");
    const ext = ctx?.getExtension("WEBGL_lose_context");
    if (!ext) throw Error("Нет WEBGL_lose_context");
    ext.loseContext();
  });
  await expect(page.locator(".photoframe img")).toBeVisible();
  await expect(button(page, "3D обзор")).toBeEnabled();
  await button(page, "3D обзор").click();
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(page.locator("canvas")).toBeVisible();
  await page.locator("header .backLink").click();
  await expect(page).toHaveURL(/\/catalog$/);
  await page.locator("header .backLink").click();
  await expect(page).toHaveURL(/\/$/);
});
test("На телефоне можно вернуться к модели и выйти из карточки", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto("/favorites");
  await ready(page);
  await page.locator('main a[href="/catalog"]').click();
  await expect(page).toHaveURL(/\/catalog$/);
  await page.locator(".card .imageBox a").first().click();
  await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true");
  await page.locator(".thumbs button").last().click();
  await button(page, "3D обзор").click();
  await expect(page.locator(".scene canvas")).toBeVisible();
  await page.locator("header .backLink").click();
  await expect(page).toHaveURL(/\/catalog$/);
  await page.locator("header .backLink").click();
  await expect(page).toHaveURL(/\/favorites$/);
});
