import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section>
      <h1>404</h1>
      <p className="muted">Страница не найдена.</p>
      <Link to="/">На главную</Link>
    </section>
  );
}
