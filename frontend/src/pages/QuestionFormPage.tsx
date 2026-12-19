import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { categoriesApi } from "../api/categories";
import { getErrorMessage } from "../api/client";
import { questionsApi } from "../api/questions";
import { ErrorBox, Loader } from "../components/Status";
import { useFetch } from "../hooks/useFetch";
import type { AnswerOption, QuestionPayload } from "../types";
import { LETTERS } from "../utils/labels";

const EMPTY: QuestionPayload = {
  category: 0,
  text: "",
  explanation: "",
  rule_reference: "",
  difficulty: "medium",
  image_url: "",
  options: [
    { text: "", is_correct: true },
    { text: "", is_correct: false },
    { text: "", is_correct: false },
  ],
};

export default function QuestionFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState<QuestionPayload>(EMPTY);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(!isEdit);
  const { data: categories } = useFetch(() => categoriesApi.all(), []);

  useEffect(() => {
    if (!id) return;
    questionsApi
      .get(Number(id))
      .then((q) => {
        setForm({
          category: q.category,
          text: q.text,
          explanation: q.explanation,
          rule_reference: q.rule_reference,
          difficulty: q.difficulty,
          image_url: q.image_url,
          options: q.options,
        });
        setReady(true);
      })
      .catch((e) => setLoadError(getErrorMessage(e)));
  }, [id]);

  useEffect(() => {
    if (!isEdit && categories?.length && !form.category) setForm((f) => ({ ...f, category: categories[0].id }));
  }, [categories, isEdit, form.category]);

  const setOption = (i: number, patch: Partial<AnswerOption>) =>
    setForm((f) => ({ ...f, options: f.options.map((o, j) => (j === i ? { ...o, ...patch } : o)) }));

  const markCorrect = (i: number) =>
    setForm((f) => ({ ...f, options: f.options.map((o, j) => ({ ...o, is_correct: j === i })) }));

  const addOption = () => setForm((f) => ({ ...f, options: [...f.options, { text: "", is_correct: false }] }));

  const removeOption = (i: number) =>
    setForm((f) => {
      const options = f.options.filter((_, j) => j !== i);
      if (!options.some((o) => o.is_correct) && options[0]) options[0] = { ...options[0], is_correct: true };
      return { ...f, options };
    });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.options.some((o) => !o.text.trim())) {
      setError("Заполните текст всех вариантов ответа.");
      return;
    }
    setSaving(true);
    try {
      const saved = isEdit ? await questionsApi.update(Number(id), form) : await questionsApi.create(form);
      navigate(`/questions?search=${encodeURIComponent(saved.text.slice(0, 40))}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loadError) return <ErrorBox message={loadError} />;
  if (!ready) return <Loader />;

  return (
    <form className="form form--wide" onSubmit={onSubmit}>
      <h1>{isEdit ? `Редактирование вопроса #${id}` : "Новый вопрос"}</h1>
      <div className="form__row">
        <label>
          Тема
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: Number(e.target.value) })}
            required
          >
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Сложность
          <select
            value={form.difficulty}
            onChange={(e) => setForm({ ...form, difficulty: e.target.value as QuestionPayload["difficulty"] })}
          >
            <option value="easy">Лёгкий</option>
            <option value="medium">Средний</option>
            <option value="hard">Сложный</option>
          </select>
        </label>
      </div>
      <label>
        Текст вопроса
        <textarea value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} rows={3} required />
      </label>

      <fieldset className="options-editor">
        <legend>Варианты ответа (отметьте правильный)</legend>
        {form.options.map((o, i) => (
          <div key={i} className="options-editor__row">
            <input
              type="radio"
              name="correct"
              checked={o.is_correct}
              onChange={() => markCorrect(i)}
              aria-label={`Вариант ${LETTERS[i]} правильный`}
            />
            <b>{LETTERS[i]}.</b>
            <input value={o.text} onChange={(e) => setOption(i, { text: e.target.value })} required />
            <button
              type="button"
              className="btn btn--ghost btn--small"
              disabled={form.options.length <= 2}
              onClick={() => removeOption(i)}
              aria-label="Удалить вариант"
            >
              ✕
            </button>
          </div>
        ))}
        {form.options.length < 6 && (
          <button type="button" className="btn btn--ghost btn--small" onClick={addOption}>
            + Вариант
          </button>
        )}
      </fieldset>

      <label>
        Объяснение
        <textarea
          value={form.explanation}
          onChange={(e) => setForm({ ...form, explanation: e.target.value })}
          rows={3}
        />
      </label>
      <div className="form__row">
        <label>
          Ссылка на правило
          <input
            value={form.rule_reference}
            onChange={(e) => setForm({ ...form, rule_reference: e.target.value })}
            placeholder="ПДД РК, раздел 5"
          />
        </label>
        <label>
          URL картинки (необязательно)
          <input
            type="url"
            value={form.image_url}
            onChange={(e) => setForm({ ...form, image_url: e.target.value })}
            placeholder="https://…"
          />
        </label>
      </div>
      <ErrorBox message={error} />
      <div className="actions">
        <button className="btn" disabled={saving}>
          {saving ? "Сохраняем…" : "Сохранить"}
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => navigate(-1)}>
          Отмена
        </button>
      </div>
    </form>
  );
}
