import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { categoriesApi } from "../api/categories";
import { getErrorMessage } from "../api/client";
import { trialApi } from "../api/trial";
import QuestionNav from "../components/QuestionNav";
import { ErrorBox } from "../components/Status";
import TestQuestion from "../components/TestQuestion";
import { useFetch } from "../hooks/useFetch";
import { useUrlParams } from "../hooks/useUrlParams";
import type { PublicQuestion, TrialResult } from "../types";

interface TrialState {
  questions: PublicQuestion[];
  answers: Record<number, number>;
  result: TrialResult | null;
}

const STORAGE_KEY = "trial_state";

function loadState(): TrialState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TrialState) : null;
  } catch {
    return null;
  }
}

/** Guest trial test: 10 questions, checked on the server, nothing saved to the DB.
 *  Progress is kept in sessionStorage so a page reload doesn't lose it. */
export default function TrialPage() {
  const { get, getNumber, set } = useUrlParams();
  const category = get("category");
  const current = getNumber("q", 1) - 1;

  const { data: categories } = useFetch(() => categoriesApi.all(), []);
  const [state, setState] = useState<TrialState | null>(loadState);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (state) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    else sessionStorage.removeItem(STORAGE_KEY);
  }, [state]);

  const start = async () => {
    setError("");
    setBusy(true);
    try {
      const questions = await trialApi.questions(category ? Number(category) : null, 10);
      if (!questions.length) throw new Error("В этой теме пока нет вопросов");
      setState({ questions, answers: {}, result: null });
      set({ q: 1 });
    } catch (e) {
      setError(e instanceof Error && !("isAxiosError" in e) ? e.message : getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const check = async () => {
    if (!state) return;
    const answers = Object.entries(state.answers).map(([q, o]) => ({ question: Number(q), option: o }));
    if (!answers.length) {
      setError("Ответьте хотя бы на один вопрос");
      return;
    }
    setBusy(true);
    try {
      setState({ ...state, result: await trialApi.check(answers) });
      set({ q: 1 });
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!state) {
    return (
      <section className="panel narrow">
        <h1>Пробный тест</h1>
        <p className="muted">
          10 случайных вопросов. Результат не сохраняется — чтобы вести историю и статистику,{" "}
          <Link to="/register">зарегистрируйтесь</Link>.
        </p>
        <label className="field">
          Тема
          <select value={category} onChange={(e) => set({ category: e.target.value }, { replace: true })}>
            <option value="">Все темы</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <ErrorBox message={error} />
        <button className="btn btn--large" onClick={start} disabled={busy}>
          {busy ? "Загрузка…" : "Начать"}
        </button>
      </section>
    );
  }

  const { questions, answers, result } = state;
  const index = Math.min(Math.max(current, 0), questions.length - 1);
  const q = questions[index];
  const resultFor = (id: number) => result?.results.find((r) => r.question === id);
  const qResult = resultFor(q.id);
  const answeredCount = Object.keys(answers).length;

  const navItems = questions.map((x) => {
    const r = resultFor(x.id);
    if (result) return { state: r?.is_correct ? ("correct" as const) : ("wrong" as const) };
    return { state: answers[x.id] ? ("answered" as const) : ("empty" as const) };
  });

  return (
    <section>
      <div className="page-head">
        <h1>Пробный тест</h1>
        {!result && (
          <button className="btn" onClick={check} disabled={busy}>
            Проверить ({answeredCount}/{questions.length})
          </button>
        )}
      </div>

      {result && (
        <div className="result-banner">
          <div className="result-banner__score">
            {result.score} / {questions.length}
          </div>
          <div>
            <p>
              Правильных ответов: {Math.round((result.score * 100) / questions.length)}%. Результат не сохранён.
            </p>
            <div className="actions">
              <Link to="/register" className="btn">
                Зарегистрироваться и сохранять прогресс
              </Link>
              <button className="btn btn--ghost" onClick={() => setState(null)}>
                Пройти ещё раз
              </button>
            </div>
          </div>
        </div>
      )}

      <QuestionNav items={navItems} current={index} onSelect={(i) => set({ q: i + 1 }, { replace: true })} />
      <div className="panel">
        <TestQuestion
          question={q}
          number={index + 1}
          total={questions.length}
          selected={answers[q.id] ?? null}
          correctOption={qResult ? qResult.correct_option : result ? -1 : null}
          explanation={qResult?.explanation ?? (result ? "Вы не ответили на этот вопрос." : null)}
          ruleReference={qResult?.rule_reference}
          onSelect={(opt) => setState({ ...state, answers: { ...answers, [q.id]: opt } })}
        />
        <div className="actions">
          <button
            className="btn btn--ghost"
            disabled={index === 0}
            onClick={() => set({ q: index }, { replace: true })}
          >
            ← Назад
          </button>
          <button
            className="btn"
            disabled={index === questions.length - 1}
            onClick={() => set({ q: index + 2 }, { replace: true })}
          >
            Следующий →
          </button>
        </div>
      </div>
      <ErrorBox message={error} />
    </section>
  );
}
