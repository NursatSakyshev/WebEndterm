import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { attemptsApi } from "../api/attempts";
import { getErrorMessage } from "../api/client";
import QuestionNav from "../components/QuestionNav";
import { ErrorBox, Loader } from "../components/Status";
import TestQuestion from "../components/TestQuestion";
import { useFetch } from "../hooks/useFetch";
import { useUrlParams } from "../hooks/useUrlParams";
import { formatDate, MODE_LABEL } from "../utils/labels";

/** Running test and its result. Current question is ?q=N, the attempt itself is on the server,
 *  so a reload continues exactly where the user stopped. */
export default function AttemptPage() {
  const { id } = useParams();
  const attemptId = Number(id);
  const { getNumber, set, params } = useUrlParams();
  const { data: attempt, setData, error, loading } = useFetch(() => attemptsApi.get(attemptId), [attemptId]);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading && !attempt) return <Loader />;
  if (error) return <ErrorBox message={error} />;
  if (!attempt) return null;

  const items = attempt.items;
  const firstOpen = items.findIndex((i) => i.answered_at === null);
  const defaultIndex = attempt.is_finished || firstOpen === -1 ? 0 : firstOpen;
  const index = params.has("q") ? Math.min(getNumber("q", 1) - 1, items.length - 1) : defaultIndex;
  const item = items[index];
  const unanswered = items.filter((i) => i.answered_at === null).length;
  const goTo = (i: number) => set({ q: i + 1 }, { replace: true });

  const answer = async (optionId: number) => {
    setActionError("");
    // pin the current question in the URL, otherwise the "first unanswered" default
    // would jump to the next question before the user sees the explanation
    if (!params.has("q")) goTo(index);
    setBusy(true);
    try {
      const updated = await attemptsApi.answer(attemptId, item.question.id, optionId);
      setData({
        ...attempt,
        answered: attempt.answered + 1,
        items: items.map((i) => (i.id === updated.id ? updated : i)),
      });
    } catch (e) {
      setActionError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    if (unanswered && !confirm(`Без ответа осталось ${unanswered}. Они будут засчитаны как ошибки. Завершить?`)) return;
    setBusy(true);
    try {
      setData(await attemptsApi.finish(attemptId));
      goTo(0);
    } catch (e) {
      setActionError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const navItems = items.map((i) => ({
    state:
      i.is_correct === true
        ? ("correct" as const)
        : i.is_correct === false || (attempt.is_finished && i.answered_at === null)
          ? ("wrong" as const)
          : ("empty" as const),
  }));

  const title = attempt.collection_name ?? attempt.category?.name ?? "Все темы";
  const mistakes = items.filter((i) => i.is_correct !== true).length;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Тест #{attempt.id}</h1>
          <p className="muted">
            {MODE_LABEL[attempt.mode]} · {title} · начат {formatDate(attempt.started_at)}
          </p>
        </div>
        {!attempt.is_finished && (
          <button className="btn" onClick={finish} disabled={busy}>
            Завершить тест
          </button>
        )}
      </div>

      {attempt.is_finished && (
        <div className={`result-banner ${attempt.percent >= 80 ? "result-banner--good" : "result-banner--bad"}`}>
          <div className="result-banner__score">{attempt.percent}%</div>
          <div>
            <p>
              Правильно {attempt.score} из {attempt.total}. Завершён {formatDate(attempt.finished_at)}.
            </p>
            <div className="actions">
              <Link to="/test/new" className="btn">
                Новый тест
              </Link>
              {mistakes > 0 && (
                <Link to="/test/new?mode=mistakes" className="btn btn--ghost">
                  Работа над ошибками ({mistakes})
                </Link>
              )}
              <Link to="/attempts" className="btn btn--ghost">
                История
              </Link>
            </div>
          </div>
        </div>
      )}

      <QuestionNav items={navItems} current={index} onSelect={goTo} />

      <div className="panel">
        <TestQuestion
          question={item.question}
          number={index + 1}
          total={items.length}
          selected={item.selected_option}
          correctOption={item.correct_option}
          explanation={item.explanation}
          ruleReference={item.rule_reference}
          disabled={busy || attempt.is_finished}
          onSelect={answer}
        />
        <ErrorBox message={actionError} />
        <div className="actions">
          <button className="btn btn--ghost" disabled={index === 0} onClick={() => goTo(index - 1)}>
            ← Назад
          </button>
          {index < items.length - 1 ? (
            <button className="btn" onClick={() => goTo(index + 1)}>
              Следующий →
            </button>
          ) : (
            !attempt.is_finished && (
              <button className="btn" onClick={finish} disabled={busy}>
                Завершить тест
              </button>
            )
          )}
        </div>
      </div>
    </section>
  );
}
