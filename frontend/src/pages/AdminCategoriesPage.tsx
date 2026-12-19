import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { categoriesApi } from "../api/categories";
import { getErrorMessage } from "../api/client";
import Pagination from "../components/Pagination";
import { ErrorBox, Loader } from "../components/Status";
import { useFetch } from "../hooks/useFetch";
import { useUrlParams } from "../hooks/useUrlParams";
import type { Category } from "../types";

function CategoryRow({ category, onChanged }: { category: Category; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: category.name, description: category.description });
  const [error, setError] = useState("");

  const save = async () => {
    try {
      await categoriesApi.update(category.id, form);
      setEditing(false);
      onChanged();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  const remove = async () => {
    if (!confirm(`Удалить тему «${category.name}»?`)) return;
    try {
      await categoriesApi.remove(category.id);
      onChanged();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  return (
    <tr>
      {editing ? (
        <>
          <td>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </td>
          <td>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </td>
        </>
      ) : (
        <>
          <td>
            <Link to={`/questions?category=${category.id}`}>{category.name}</Link>
          </td>
          <td className="muted">{category.description || "—"}</td>
        </>
      )}
      <td>{category.questions_count}</td>
      <td className="table__actions">
        {editing ? (
          <>
            <button className="btn btn--small" onClick={save}>
              Сохранить
            </button>
            <button className="btn btn--ghost btn--small" onClick={() => setEditing(false)}>
              Отмена
            </button>
          </>
        ) : (
          <>
            <button className="btn btn--ghost btn--small" onClick={() => setEditing(true)}>
              Изменить
            </button>
            <button className="btn btn--ghost btn--small" onClick={remove}>
              Удалить
            </button>
          </>
        )}
        {error && <div className="error small">{error}</div>}
      </td>
    </tr>
  );
}

export default function AdminCategoriesPage() {
  const { get, getNumber, set } = useUrlParams();
  const search = get("search");
  const ordering = get("ordering", "name");
  const page = getNumber("page", 1);
  const [form, setForm] = useState({ name: "", description: "" });
  const [formError, setFormError] = useState("");
  const { data, error, loading, reload } = useFetch(
    () => categoriesApi.list({ search, ordering, page }),
    [search, ordering, page],
  );

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    try {
      await categoriesApi.create(form);
      setForm({ name: "", description: "" });
      reload();
    } catch (err) {
      setFormError(getErrorMessage(err));
    }
  };

  return (
    <>
      <form className="panel inline-form" onSubmit={create}>
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Название темы"
          required
        />
        <input
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Описание"
        />
        <button className="btn">Добавить тему</button>
        <ErrorBox message={formError} />
      </form>
      <div className="toolbar">
        <input
          defaultValue={search}
          placeholder="Поиск темы… (Enter)"
          onKeyDown={(e) => e.key === "Enter" && set({ search: e.currentTarget.value })}
        />
        <select value={ordering} onChange={(e) => set({ ordering: e.target.value })} aria-label="Сортировка">
          <option value="name">По названию</option>
          <option value="-questions_count">Больше вопросов</option>
          <option value="questions_count">Меньше вопросов</option>
        </select>
      </div>
      {loading && <Loader />}
      <ErrorBox message={error} />
      {data && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Название</th>
                <th>Описание</th>
                <th>Вопросов</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.results.map((c) => (
                <CategoryRow key={`${c.id}-${c.name}-${c.description}`} category={c} onChanged={reload} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={page} count={data.count} onChange={(p) => set({ page: p })} />}
    </>
  );
}
