import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { categoriesApi } from "../api/categories";
import { getErrorMessage } from "../api/client";
import { savedApi } from "../api/saved";
import Pagination from "../components/Pagination";
import QuestionCard from "../components/QuestionCard";
import { Empty, ErrorBox, Loader } from "../components/Status";
import { useFetch } from "../hooks/useFetch";
import { useUrlParams } from "../hooks/useUrlParams";
import type { SavedQuestion } from "../types";
import { formatDate } from "../utils/labels";

function NoteEditor({ saved, onSaved }: { saved: SavedQuestion; onSaved: (s: SavedQuestion) => void }) {
  const [note, setNote] = useState(saved.note);
  const [status, setStatus] = useState("");
  const dirty = note !== saved.note;

  const save = async () => {
    try {
      onSaved(await savedApi.updateNote(saved.id, note));
      setStatus("Сохранено");
    } catch (e) {
      setStatus(getErrorMessage(e));
    }
  };

  return (
    <div className="note">
      <textarea
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setStatus("");
        }}
        placeholder="Ваша заметка к вопросу…"
        rows={2}
      />
      <div className="actions">
        <button className="btn btn--small" disabled={!dirty} onClick={save}>
          Сохранить заметку
        </button>
        <span className="muted small">{status || `Добавлено ${formatDate(saved.created_at)}`}</span>
      </div>
    </div>
  );
}

export default function SavedPage() {
  const { get, getNumber, set } = useUrlParams();
  const category = get("category");
  const difficulty = get("difficulty");
  const search = get("search");
  const ordering = get("ordering", "-created_at");
  const page = getNumber("page", 1);
  const [query, setQuery] = useState(search);

  const { data: categories } = useFetch(() => categoriesApi.all(), []);
  const { data, setData, error, loading } = useFetch(
    () => savedApi.list({ category, difficulty, search, ordering, page }),
    [category, difficulty, search, ordering, page],
  );

  const replace = (s: SavedQuestion) =>
    data && setData({ ...data, results: data.results.map((x) => (x.id === s.id ? s : x)) });
  const drop = (id: number) =>
    data && setData({ ...data, count: data.count - 1, results: data.results.filter((x) => x.id !== id) });

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    set({ search: query });
  };

  return (
    <section>
      <div className="page-head">
        <h1>Закладки</h1>
      </div>
      <div className="toolbar">
        <form onSubmit={onSearch} className="toolbar__search">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по вопросу или заметке…" />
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
          <option value="-created_at">Сначала новые</option>
          <option value="created_at">Сначала старые</option>
        </select>
      </div>
      {loading && <Loader />}
      <ErrorBox message={error} />
      {data && data.results.length === 0 && (
        <Empty>
          Закладок нет. Отмечайте сложные вопросы в <Link to="/questions">банке вопросов</Link>.
        </Empty>
      )}
      <div className="stack">
        {data?.results.map((s) => (
          <QuestionCard
            key={s.id}
            question={{ ...s.question, saved_id: s.id }}
            revealed
            onUpdate={(q) => (q.saved_id === null ? drop(s.id) : replace({ ...s, question: q }))}
            extra={<NoteEditor saved={s} onSaved={replace} />}
          />
        ))}
      </div>
      {data && <Pagination page={page} count={data.count} onChange={(p) => set({ page: p })} />}
    </section>
  );
}
