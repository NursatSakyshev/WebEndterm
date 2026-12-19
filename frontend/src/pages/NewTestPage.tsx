import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { attemptsApi } from "../api/attempts";
import { categoriesApi } from "../api/categories";
import { getErrorMessage } from "../api/client";
import { collectionsApi } from "../api/collections";
import { ErrorBox } from "../components/Status";
import { useFetch } from "../hooks/useFetch";
import { useUrlParams } from "../hooks/useUrlParams";
import type { AttemptMode } from "../types";
import { MODE_LABEL } from "../utils/labels";

const SIZES = [5, 10, 20, 40];

/** Test settings live in the URL, so links like /test/new?mode=mistakes work and survive reloads. */
export default function NewTestPage() {
  const navigate = useNavigate();
  const { get, getNumber, set } = useUrlParams();
  const mode = (get("mode", "random") as AttemptMode) || "random";
  const category = get("category");
  const collection = get("collection");
  const size = getNumber("size", 20);

  const { data: categories } = useFetch(() => categoriesApi.all(), []);
  const { data: collections } = useFetch(() => collectionsApi.all(), []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const attempt = await attemptsApi.start({
        mode,
        size,
        category: category ? Number(category) : null,
        collection: mode === "collection" && collection ? Number(collection) : null,
      });
      navigate(`/attempts/${attempt.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const update = (patch: Record<string, string | number>) => set(patch, { replace: true });

  return (
    <form className="form form--wide" onSubmit={onSubmit}>
      <h1>Новый тест</h1>

      <fieldset className="mode-picker">
        <legend>Режим</legend>
        {(Object.keys(MODE_LABEL) as AttemptMode[]).map((m) => (
          <label key={m} className={`mode-option ${mode === m ? "mode-option--active" : ""}`}>
            <input type="radio" name="mode" checked={mode === m} onChange={() => update({ mode: m })} />
            <b>{MODE_LABEL[m]}</b>
            <span className="muted small">
              {m === "random" && "Случайные вопросы из базы"}
              {m === "mistakes" && "Только вопросы, где вы ошиблись последний раз"}
              {m === "collection" && "Вопросы из вашей подборки"}
            </span>
          </label>
        ))}
      </fieldset>

      <div className="form__row">
        {mode === "collection" ? (
          <label>
            Подборка
            <select value={collection} onChange={(e) => update({ collection: e.target.value })} required>
              <option value="">Выберите подборку</option>
              {collections?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.questions_count})
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            Тема
            <select value={category} onChange={(e) => update({ category: e.target.value })}>
              <option value="">Все темы</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Количество вопросов
          <select value={size} onChange={(e) => update({ size: e.target.value })}>
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ErrorBox message={error} />
      <button className="btn btn--large" disabled={busy}>
        {busy ? "Создаём…" : "Начать тест"}
      </button>
    </form>
  );
}
