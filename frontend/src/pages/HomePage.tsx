import { Link } from "react-router-dom";
import { categoriesApi } from "../api/categories";
import { ErrorBox, Loader } from "../components/Status";
import { useAuth } from "../context/AuthContext";
import { useFetch } from "../hooks/useFetch";
import { plural } from "../utils/labels";

export default function HomePage() {
  const { user } = useAuth();
  const { data: categories, error, loading } = useFetch(() => categoriesApi.all(), []);

  return (
    <>
      <section className="hero">
        <h1>Подготовка к теории ПДД РК</h1>
        <p className="hero__lead">
          Решайте тесты по темам, разбирайте ошибки с объяснениями и следите за прогрессом.
        </p>
        <div className="actions">
          {user ? (
            <>
              <Link to="/test/new" className="btn btn--large">
                Начать тест
              </Link>
              <Link to="/mistakes" className="btn btn--ghost btn--large">
                Работа над ошибками
              </Link>
            </>
          ) : (
            <>
              <Link to="/trial" className="btn btn--large">
                Пробный тест без регистрации
              </Link>
              <Link to="/register" className="btn btn--ghost btn--large">
                Создать аккаунт
              </Link>
            </>
          )}
        </div>
        {!user && (
          <p className="muted small">
            Гостям доступны банк вопросов и пробный тест. После регистрации сохраняются история попыток, статистика по
            темам, закладки и собственные подборки.
          </p>
        )}
      </section>

      <h2>Темы</h2>
      {loading && <Loader />}
      <ErrorBox message={error} />
      <div className="grid">
        {categories?.map((c) => (
          <Link key={c.id} to={`/questions?category=${c.id}`} className="card card--link">
            <h3>{c.name}</h3>
            <p className="muted">{c.description || "—"}</p>
            <span className="badge">
              {c.questions_count} {plural(c.questions_count, "вопрос", "вопроса", "вопросов")}
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
