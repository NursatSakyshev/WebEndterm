import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { categoriesApi } from "../api/categories";
import { questionsApi } from "../api/questions";
import Pagination from "../components/Pagination";
import QuestionCard from "../components/QuestionCard";
import { Empty, ErrorBox, Loader } from "../components/Status";
import { useFetch } from "../hooks/useFetch";
import { useUrlParams } from "../hooks/useUrlParams";

export default function MistakesPage() {
  const { get, getNumber, set } = useUrlParams();
  const category = get("category");
  const search = get("search");
  const page = getNumber("page", 1);
  const [query, setQuery] = useState(search);

  const { data: categories } = useFetch(() => categoriesApi.all(), []);
  const { data, setData, error, loading } = useFetch(
    () => questionsApi.mistakes({ category, search, page }),
    [category, search, page],
  );

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    set({ search: query });
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Работа над ошибками</h1>
          <p className="muted">
            Вопросы, на которые вы в последний раз ответили неверно. После правильного ответа вопрос исчезнет из списка.
          </p>
        </div>
        {data && data.count > 0 && (
          <Link to={`/test/new?mode=mistakes${category ? `&category=${category}` : ""}`} className="btn">
            Пройти тест по ошибкам ({data.count})
          </Link>
        )}
      </div>
      <div className="toolbar">
        <form onSubmit={onSearch} className="toolbar__search">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск…" />
          <button className="btn">Найти</button>
        </form>
        <select value={category} onChange={(e) => set({ category: e.target.value })} aria-label="Тема">
          <option value="">Все темы</option>
          {categories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      {loading && <Loader />}
      <ErrorBox message={error} />
      {data && data.results.length === 0 && (
        <Empty>
          Ошибок нет 🎉 <Link to="/test/new">Пройдите тест</Link>, чтобы проверить себя.
        </Empty>
      )}
      <div className="stack">
        {data?.results.map((q) => (
          <QuestionCard
            key={q.id}
            question={q}
            revealed
            onUpdate={(nq) => setData({ ...data, results: data.results.map((x) => (x.id === nq.id ? nq : x)) })}
          />
        ))}
      </div>
      {data && <Pagination page={page} count={data.count} onChange={(p) => set({ page: p })} />}
    </section>
  );
}
