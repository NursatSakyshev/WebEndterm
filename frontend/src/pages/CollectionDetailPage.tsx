import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { collectionsApi } from "../api/collections";
import QuestionCard from "../components/QuestionCard";
import { Empty, ErrorBox, Loader } from "../components/Status";
import { useFetch } from "../hooks/useFetch";

export default function CollectionDetailPage() {
  const { id } = useParams();
  const collectionId = Number(id);
  const navigate = useNavigate();
  const { data, setData, error, loading } = useFetch(() => collectionsApi.get(collectionId), [collectionId]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [formError, setFormError] = useState("");

  if (loading && !data) return <Loader />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  const startEdit = () => {
    setForm({ name: data.name, description: data.description });
    setFormError("");
    setEditing(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const updated = await collectionsApi.update(collectionId, form);
      setData({ ...data, ...updated });
      setEditing(false);
    } catch (err) {
      setFormError(getErrorMessage(err));
    }
  };

  const removeQuestion = async (questionId: number) => {
    try {
      await collectionsApi.removeQuestion(collectionId, questionId);
      setData({
        ...data,
        questions_count: data.questions_count - 1,
        questions: data.questions.filter((q) => q.id !== questionId),
      });
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const removeCollection = async () => {
    if (!confirm(`Удалить подборку «${data.name}»?`)) return;
    await collectionsApi.remove(collectionId);
    navigate("/collections");
  };

  return (
    <section>
      <p className="small">
        <Link to="/collections">← Все подборки</Link>
      </p>
      {editing ? (
        <form className="panel inline-form" onSubmit={save}>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Описание"
          />
          <button className="btn">Сохранить</button>
          <button type="button" className="btn btn--ghost" onClick={() => setEditing(false)}>
            Отмена
          </button>
          <ErrorBox message={formError} />
        </form>
      ) : (
        <div className="page-head">
          <div>
            <h1>{data.name}</h1>
            <p className="muted">{data.description || "Без описания"}</p>
          </div>
          <div className="actions">
            {data.questions.length > 0 && (
              <Link to={`/test/new?mode=collection&collection=${data.id}`} className="btn">
                Пройти тест
              </Link>
            )}
            <button className="btn btn--ghost" onClick={startEdit}>
              Изменить
            </button>
            <button className="btn btn--ghost" onClick={removeCollection}>
              Удалить
            </button>
          </div>
        </div>
      )}

      {data.questions.length === 0 && (
        <Empty>
          В подборке нет вопросов. Добавляйте их кнопкой «+ В подборку» в <Link to="/questions">банке вопросов</Link>.
        </Empty>
      )}
      <div className="stack">
        {data.questions.map((q) => (
          <QuestionCard
            key={q.id}
            question={q}
            onUpdate={(nq) => setData({ ...data, questions: data.questions.map((x) => (x.id === nq.id ? nq : x)) })}
            extra={
              <button className="btn btn--ghost btn--small" onClick={() => removeQuestion(q.id)}>
                Убрать из подборки
              </button>
            }
          />
        ))}
      </div>
    </section>
  );
}
