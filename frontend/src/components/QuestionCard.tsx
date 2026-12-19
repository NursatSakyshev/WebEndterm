import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { questionsApi } from "../api/questions";
import { useAuth } from "../context/AuthContext";
import type { Question } from "../types";
import { DIFFICULTY_LABEL, LETTERS } from "../utils/labels";
import AddToCollection from "./AddToCollection";
import BookmarkButton from "./BookmarkButton";

interface Props {
  question: Question;
  onUpdate?: (q: Question) => void;
  onDeleted?: (id: number) => void;
  revealed?: boolean;
  extra?: ReactNode;
}

/** Study-mode card: question, options, "show answer", bookmark / collection / moderator actions. */
export default function QuestionCard({ question, onUpdate, onDeleted, revealed = false, extra }: Props) {
  const { user } = useAuth();
  const [show, setShow] = useState(revealed);

  const remove = async () => {
    if (!confirm("Удалить вопрос? Он пропадёт из подборок и истории.")) return;
    try {
      await questionsApi.remove(question.id);
      onDeleted?.(question.id);
    } catch (e) {
      alert(getErrorMessage(e));
    }
  };

  return (
    <article className="card question-card">
      <div className="question-card__meta">
        <span className="badge">{question.category_detail.name}</span>
        <span className={`badge badge--${question.difficulty}`}>{DIFFICULTY_LABEL[question.difficulty]}</span>
        <span className="muted small">#{question.id}</span>
      </div>
      <h3>{question.text}</h3>
      {question.image_url && <img className="question-image" src={question.image_url} alt="" loading="lazy" />}
      <ol className="options">
        {question.options.map((o, i) => (
          <li key={o.id ?? i} className={`option ${show && o.is_correct ? "option--correct" : ""}`}>
            <b>{LETTERS[i]}.</b> {o.text}
          </li>
        ))}
      </ol>
      {show && (question.explanation || question.rule_reference) && (
        <div className="explanation">
          {question.explanation}
          {question.rule_reference && <div className="muted small">{question.rule_reference}</div>}
        </div>
      )}
      <div className="actions">
        <button className="btn btn--ghost btn--small" onClick={() => setShow(!show)}>
          {show ? "Скрыть ответ" : "Показать ответ"}
        </button>
        {user && (
          <>
            <BookmarkButton
              questionId={question.id}
              savedId={question.saved_id}
              onChange={(saved_id) => onUpdate?.({ ...question, saved_id })}
            />
            <AddToCollection questionId={question.id} />
          </>
        )}
        {user?.role === "moderator" && (
          <>
            <Link to={`/questions/${question.id}/edit`} className="btn btn--ghost btn--small">
              Изменить
            </Link>
            <button className="btn btn--danger btn--small" onClick={remove}>
              Удалить
            </button>
          </>
        )}
        {extra}
      </div>
    </article>
  );
}
