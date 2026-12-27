import { Pool } from "pg";
import { z } from "zod";
import { randomUUID } from "node:crypto";
const text = z.string().trim().min(1).max(240);
const order = z.object({
  customer: z.object({
    firstName: text,
    lastName: text,
    phone: z.string().regex(/^\+?\d{10,15}$/),
    email: z.string().email().max(254),
    city: text,
    address: text,
    zip: z.string().regex(/^\d{6}$/),
    delivery: z.enum(["local", "shipping"]),
    comment: z.string().max(800).optional(),
  }),
  items: z
    .array(
      z.object({
        sku: text,
        size: z.number().min(1).max(70),
        qty: z.number().int().min(1).max(20),
        price: z.number().int().positive(),
      }),
    )
    .min(1)
    .max(40),
});
let pool: Pool | undefined;
export async function POST(request: Request) {
  if (process.env.ORDERS_ENABLED !== "true" || !process.env.DATABASE_URL)
    return Response.json({ error: "Приём заказов отключён" }, { status: 503 });
  const parsed = order.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Проверьте данные заказа" }, { status: 400 });
  const { customer, items } = parsed.data;
  if (
    new Set(items.map((x) => JSON.stringify([x.sku, x.size]))).size !==
    items.length
  )
    return Response.json(
      { error: "Объедините одинаковые позиции" },
      { status: 400 },
    );
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL });
  const db = await pool.connect(),
    id = randomUUID();
  try {
    await db.query("BEGIN");
    let sum = 0;
    for (const x of items.sort(
      (a, b) => a.sku.localeCompare(b.sku) || a.size - b.size,
    )) {
      const row = await db.query(
        "UPDATE inventory SET available=available-$3 WHERE sku=$1 AND size=$2 AND available>=$3 AND price_rub=$4 RETURNING price_rub",
        [x.sku, x.size, x.qty, x.price],
      );
      if (!row.rowCount) {
        await db.query("ROLLBACK");
        return Response.json(
          { error: "Цена или остаток изменились" },
          { status: 409 },
        );
      }
      sum += row.rows[0].price_rub * x.qty;
    }
    await db.query(
      "INSERT INTO orders(id,customer,amount_rub) VALUES($1,$2,$3)",
      [id, customer, sum],
    );
    for (const x of items)
      await db.query(
        "INSERT INTO order_items(order_id,sku,size,price_rub,quantity) VALUES ($1,$2,$3,$4,$5)",
        [id, x.sku, x.size, x.price, x.qty],
      );
    await db.query("COMMIT");
    return Response.json({ id, sum, status: "pending" }, { status: 201 });
  } catch {
    await db.query("ROLLBACK");
    return Response.json({ error: "Заказ не создан" }, { status: 500 });
  } finally {
    db.release();
  }
}
