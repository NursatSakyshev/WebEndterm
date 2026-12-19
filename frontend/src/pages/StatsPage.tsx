import { Link } from "react-router-dom";
import { statsApi } from "../api/stats";
import { Empty, ErrorBox, Loader } from "../components/Status";
import { useFetch } from "../hooks/useFetch";
import { formatDate } from "../utils/labels";

export default function StatsPage() {
  const { data: s, error, loading } = useFetch(() => statsApi.me(), []);

  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} />;
  if (!s) return null;

  const tiles = [
    { label: "Завершено тестов", value: s.attempts_finished },
    { label: "Средний результат", value: `${s.avg_percent}%` },
    { label: "Лучший результат", value: `${s.best_percent}%` },
    { label: "Отвечено вопросов", value: s.questions_answered },
    { label: "Ошибок к разбору", value: s.mistakes_to_review, link: "/mistakes" },
    { label: "Закладок", value: s.saved_questions, link: "/saved" },
  ];

  return (
    <section>
      <h1>Статистика</h1>
      <div className="tiles">
        {tiles.map((t) => (
          <div key={t.label} className="tile">
            <div className="tile__value">{t.value}</div>
            <div className="tile__label">{t.link ? <Link to={t.link}>{t.label}</Link> : t.label}</div>
          </div>
        ))}
      </div>

      {s.questions_answered === 0 ? (
        <Empty>
          Данных пока нет. <Link to="/test/new">Пройдите тест</Link>, и здесь появится прогресс по темам.
        </Empty>
      ) : (
        <div className="two-col">
          <div className="panel">
            <h2>Точность по темам</h2>
            <p className="muted small">Доля правильных ответов. Слабые темы стоит повторить.</p>
            <div className="bars">
              {[...s.by_category]
                .sort((a, b) => a.accuracy - b.accuracy)
                .map((c) => (
                  <div key={c.category_id} className="bar-row">
                    <div className="bar-row__label">
                      <Link to={`/test/new?category=${c.category_id}`}>{c.category_name}</Link>
                      <span className="muted small">
                        {c.correct}/{c.answered}
                      </span>
                    </div>
                    <div className="bar">
                      <div
                        className={`bar__fill ${c.accuracy >= 80 ? "bar__fill--good" : c.accuracy >= 50 ? "bar__fill--mid" : "bar__fill--bad"}`}
                        style={{ width: `${c.accuracy}%` }}
                      />
                      <span className="bar__value">{c.accuracy}%</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
          <div className="panel">
            <h2>Последние тесты</h2>
            <p className="muted small">Результаты последних {s.recent_attempts.length} завершённых попыток.</p>
            <div className="column-chart" role="img" aria-label="Результаты последних тестов">
              {s.recent_attempts.map((a) => (
                <Link
                  key={a.id}
                  to={`/attempts/${a.id}`}
                  className="column-chart__col"
                  title={`${formatDate(a.finished_at)}: ${a.score}/${a.total}`}
                >
                  <span className="column-chart__value">{a.percent}</span>
                  <span
                    className={`column-chart__bar ${a.percent >= 80 ? "bar__fill--good" : a.percent >= 50 ? "bar__fill--mid" : "bar__fill--bad"}`}
                    style={{ height: `${Math.max(a.percent, 3)}%` }}
                  />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
