import { Link } from "react-router-dom";
import { attemptsApi } from "../api/attempts";
import { categoriesApi } from "../api/categories";
import { getErrorMessage } from "../api/client";
import Pagination from "../components/Pagination";
import { Empty, ErrorBox, Loader } from "../components/Status";
import { useFetch } from "../hooks/useFetch";
import { useUrlParams } from "../hooks/useUrlParams";
import { formatDate, MODE_LABEL } from "../utils/labels";

export default function AttemptsPage() {
  const { get, getNumber, set } = useUrlParams();
  const mode = get("mode");
  const finished = get("finished");
  const category = get("category");
  const ordering = get("ordering", "-started_at");
  const page = getNumber("page", 1);

  const { data: categories } = useFetch(() => categoriesApi.all(), []);
  const { data, error, loading, reload } = useFetch(
    () => attemptsApi.list({ mode, finished, category, ordering, page }),
    [mode, finished, category, ordering, page],
  );

  const remove = async (id: number) => {
    if (!confirm("Удалить попытку из истории?")) return;
    try {
      await attemptsApi.remove(id);
      reload();
    } catch (e) {
      alert(getErrorMessage(e));
    }
  };

  return (
    <section>
      <div className="page-head">
        <h1>История попыток</h1>
        <Link to="/test/new" className="btn">
          Новый тест
        </Link>
      </div>
      <div className="toolbar">
        <select value={mode} onChange={(e) => set({ mode: e.target.value })} aria-label="Режим">
          <option value="">Все режимы</option>
          {Object.entries(MODE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select value={category} onChange={(e) => set({ category: e.target.value })} aria-label="Тема">
          <option value="">Все темы</option>
          {categories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={finished} onChange={(e) => set({ finished: e.target.value })} aria-label="Статус">
          <option value="">Любой статус</option>
          <option value="true">Завершённые</option>
          <option value="false">Незавершённые</option>
        </select>
        <select value={ordering} onChange={(e) => set({ ordering: e.target.value })} aria-label="Сортировка">
          <option value="-started_at">Сначала новые</option>
          <option value="started_at">Сначала старые</option>
          <option value="-percent">Лучший результат</option>
          <option value="percent">Худший результат</option>
        </select>
      </div>

      {loading && <Loader />}
      <ErrorBox message={error} />
      {data && data.results.length === 0 && (
        <Empty>
          Попыток пока нет. <Link to="/test/new">Пройдите первый тест</Link>
        </Empty>
      )}
      {data && data.results.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Режим / тема</th>
                <th>Результат</th>
                <th>Статус</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.results.map((a) => (
                <tr key={a.id}>
                  <td>{formatDate(a.started_at)}</td>
                  <td>
                    {MODE_LABEL[a.mode]}
                    <div className="muted small">{a.collection_name ?? a.category?.name ?? "Все темы"}</div>
                  </td>
                  <td>
                    {a.is_finished ? (
                      <>
                        <b className={a.percent >= 80 ? "text-good" : "text-bad"}>{a.percent}%</b>{" "}
                        <span className="muted small">
                          ({a.score}/{a.total})
                        </span>
                      </>
                    ) : (
                      <span className="muted">
                        {a.answered}/{a.total} отвечено
                      </span>
                    )}
                  </td>
                  <td>{a.is_finished ? "Завершён" : <span className="badge badge--medium">В процессе</span>}</td>
                  <td className="table__actions">
                    <Link to={`/attempts/${a.id}`} className="btn btn--ghost btn--small">
                      {a.is_finished ? "Разбор" : "Продолжить"}
                    </Link>
                    <button className="btn btn--ghost btn--small" onClick={() => remove(a.id)} aria-label="Удалить">
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={page} count={data.count} onChange={(p) => set({ page: p })} />}
    </section>
  );
}
