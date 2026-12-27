import Link from "next/link";
export default function NotFound() {
  return (
    <div className="page wrap empty">
      <h1>404</h1>
      <h3>Страница потерялась</h3>
      <Link className="btn" href="/catalog">
        В каталог ↗
      </Link>
    </div>
  );
}
