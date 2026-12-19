import type { PublicQuestion } from "../types";
import { LETTERS } from "../utils/labels";

interface Props {
  question: PublicQuestion;
  number: number;
  total: number;
  selected: number | null;
  /** Known only after answering: then options get coloured. */
  correctOption: number | null;
  explanation?: string | null;
  ruleReference?: string | null;
  disabled?: boolean;
  onSelect?: (optionId: number) => void;
}

export default function TestQuestion(props: Props) {
  const { question, number, total, selected, correctOption, explanation, ruleReference, disabled, onSelect } = props;
  const revealed = correctOption !== null;

  const optionClass = (id: number) => {
    if (revealed && id === correctOption) return "answer answer--correct";
    if (revealed && id === selected) return "answer answer--wrong";
    if (id === selected) return "answer answer--selected";
    return "answer";
  };

  return (
    <div className="test-question">
      <p className="muted small">
        Вопрос {number} из {total} · {question.category.name}
      </p>
      <h2>{question.text}</h2>
      {question.image_url && <img className="question-image" src={question.image_url} alt="" />}
      <div className="answers">
        {question.options.map((o, i) => (
          <button
            key={o.id}
            className={optionClass(o.id)}
            disabled={disabled || revealed}
            onClick={() => onSelect?.(o.id)}
          >
            <b>{LETTERS[i]}.</b> {o.text}
          </button>
        ))}
      </div>
      {revealed && (
        <div className={`explanation ${selected === correctOption ? "explanation--ok" : "explanation--bad"}`}>
          <b>{selected === null ? "Нет ответа." : selected === correctOption ? "Верно!" : "Неверно."}</b>{" "}
          {explanation || ""}
          {ruleReference && <div className="muted small">{ruleReference}</div>}
        </div>
      )}
    </div>
  );
}
