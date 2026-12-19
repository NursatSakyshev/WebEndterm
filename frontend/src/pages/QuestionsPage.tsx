import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { categoriesApi } from "../api/categories";
import { questionsApi } from "../api/questions";
import Pagination from "../components/Pagination";
import QuestionCard from "../components/QuestionCard";
import { Empty, ErrorBox, Loader } from "../components/Status";
import { useAuth } from "../context/AuthContext";
import { useFetch } from "../hooks/useFetch";
import { useUrlParams } from "../hooks/useUrlParams";

export default function QuestionsPage() {
  const { user } = useAuth();
  const { get, getNumber, set } = useUrlParams();
  const category = get("category");
  const difficulty = get("difficulty");
  const search = get("search");
  const ordering = get("ordering", "id");
  const page = getNumber("page", 1);

  const [query, setQuery] = useState(search);
  const { data: categories } = useFetch(() => categoriesApi.all(), []);
  const { data, setData, error, loading } = useFetch(
    () => questionsApi.list({ category, difficulty, search, ordering, page }),
    [category, difficulty, search, ordering, page],
  );

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    set({ search: query });
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Банк вопросов</h1>
          <p className="muted">{data ? `Найдено: ${data.count}` : " "}</p>
        </div>
        {user?.role === "moderator" && (
          <Link to="/questions/new" className="btn">
            + Новый вопрос
          </Link>
        )}
      </div>

      <div className="toolbar">
        <form onSubmit={onSearch} className="toolbar__search">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по тексту вопроса…" />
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
        <select value={difficulty} onChange={(e) => set({ difficulty: e.target.value })} aria-label="Сложность">
          <option value="">Любая сложность</option>
          <option value="easy">Лёгкие</option>
          <option value="medium">Средние</option>
          <option value="hard">Сложные</option>
        </select>
        <select value={ordering} onChange={(e) => set({ ordering: e.target.value })} aria-label="Сортировка">
          <option value="id">По порядку</option>
          <option value="-created_at">Сначала новые</option>
          <option value="category__name">По теме</option>
        </select>
        {(category || difficulty || search) && (
          <button
            className="btn btn--ghost"
            onClick={() => {
              setQuery("");
              set({ category: null, difficulty: null, search: null });
            }}
          >
            Сбросить
          </button>
        )}
      </div>

      {loading && <Loader />}
      <ErrorBox message={error} />
      {data && data.results.length === 0 && <Empty>По вашему запросу вопросов нет.</Empty>}
      <div className="stack">
        {data?.results.map((q) => (
          <QuestionCard
            key={q.id}
            question={q}
            onUpdate={(nq) => setData({ ...data, results: data.results.map((x) => (x.id === nq.id ? nq : x)) })}
            onDeleted={(id) =>
              setData({ ...data, count: data.count - 1, results: data.results.filter((x) => x.id !== id) })
            }
          />
        ))}
      </div>
      {data && <Pagination page={page} count={data.count} onChange={(p) => set({ page: p })} />}
    </section>
  );
}
