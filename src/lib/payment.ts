// Вызывать на сервере после подтверждения заказа и стоимости доставки.
import "server-only";
export async function requestPayment(orderId: string, amountRub: number) {
  const { PAYMENT_ENDPOINT, PAYMENT_SECRET } = process.env;
  if (
    !PAYMENT_ENDPOINT ||
    !PAYMENT_SECRET ||
    new URL(PAYMENT_ENDPOINT).protocol !== "https:"
  )
    throw Error("Платёжный шлюз не настроен");
  const res = await fetch(PAYMENT_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + PAYMENT_SECRET,
      "Idempotency-Key": orderId,
    },
    body: JSON.stringify({ orderId, amountRub, currency: "RUB" }),
    redirect: "error",
  });
  if (!res.ok) throw Error("Шлюз не создал платёж");
  return res.json();
}
