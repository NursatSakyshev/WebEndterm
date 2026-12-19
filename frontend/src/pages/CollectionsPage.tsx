import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { collectionsApi } from "../api/collections";
import Pagination from "../components/Pagination";
import { Empty, ErrorBox, Loader } from "../components/Status";
import { useFetch } from "../hooks/useFetch";
import { useUrlParams } from "../hooks/useUrlParams";
import { formatDate, plural } from "../utils/labels";

export default function CollectionsPage() {
  const { get, getNumber, set } = useUrlParams();
  const search = get("search");
  const ordering = get("ordering", "-updated_at");
  const page = getNumber("page", 1);
  const [query, setQuery] = useState(search);
  const [form, setForm] = useState({ name: "", description: "" });
  const [formError, setFormError] = useState("");

  const { data, error, loading, reload } = useFetch(
    () => collectionsApi.list({ search, ordering, page }),
    [search, ordering, page],
  );

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    try {
      await collectionsApi.create(form);
      setForm({ name: "", description: "" });
      reload();
    } catch (err) {
      setFormError(getErrorMessage(err));
    }
  };

  const remove = async (id: number, name: string) => {
    if (!confirm(`Удалить подборку «${name}»? Сами вопросы останутся в базе.`)) return;
    try {
      await collectionsApi.remove(id);
      reload();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Мои подборки</h1>
          <p className="muted">Собирайте вопросы в наборы и проходите по ним тесты.</p>
        </div>
      </div>

      <form className="panel inline-form" onSubmit={create}>
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Название новой подборки"
          required
          maxLength={100}
        />
        <input
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Описание (необязательно)"
        />
        <button className="btn">Создать</button>
        <ErrorBox message={formError} />
      </form>

      <div className="toolbar">
        <form
          className="toolbar__search"
          onSubmit={(e) => {
            e.preventDefault();
            set({ search: query });
          }}
        >
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск подборки…" />
          <button className="btn">Найти</button>
        </form>
        <select value={ordering} onChange={(e) => set({ ordering: e.target.value })} aria-label="Сортировка">
          <option value="-updated_at">Недавно изменённые</option>
          <option value="name">По названию</option>
          <option value="-questions_count">Больше вопросов</option>
        </select>
      </div>

      {loading && <Loader />}
      <ErrorBox message={error} />
      {data && data.results.length === 0 && <Empty>Подборок пока нет — создайте первую выше.</Empty>}
      <div className="grid">
        {data?.results.map((c) => (
          <article key={c.id} className="card">
            <h3>
              <Link to={`/collections/${c.id}`}>{c.name}</Link>
            </h3>
            <p className="muted">{c.description || "—"}</p>
            <p className="small muted">
              {c.questions_count} {plural(c.questions_count, "вопрос", "вопроса", "вопросов")} · изменена{" "}
              {formatDate(c.updated_at)}
            </p>
            <div className="actions">
              <Link to={`/collections/${c.id}`} className="btn btn--ghost btn--small">
                Открыть
              </Link>
              {c.questions_count > 0 && (
                <Link to={`/test/new?mode=collection&collection=${c.id}`} className="btn btn--small">
                  Тест
                </Link>
              )}
              <button className="btn btn--ghost btn--small" onClick={() => remove(c.id, c.name)}>
                Удалить
              </button>
            </div>
          </article>
        ))}
      </div>
      {data && <Pagination page={page} count={data.count} onChange={(p) => set({ page: p })} />}
    </section>
  );
}
