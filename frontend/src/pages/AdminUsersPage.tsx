import { getErrorMessage } from "../api/client";
import { usersApi } from "../api/users";
import Pagination from "../components/Pagination";
import { ErrorBox, Loader } from "../components/Status";
import { useAuth } from "../context/AuthContext";
import { useFetch } from "../hooks/useFetch";
import { useUrlParams } from "../hooks/useUrlParams";
import type { AdminUser, Role } from "../types";
import { formatDate } from "../utils/labels";

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const { get, getNumber, set } = useUrlParams();
  const search = get("search");
  const role = get("role");
  const ordering = get("ordering", "-date_joined");
  const page = getNumber("page", 1);
  const { data, setData, error, loading } = useFetch(
    () => usersApi.list({ search, role, ordering, page }),
    [search, role, ordering, page],
  );

  const update = async (u: AdminUser, payload: { role?: Role; is_active?: boolean }) => {
    try {
      const updated = await usersApi.update(u.id, payload);
      if (data) setData({ ...data, results: data.results.map((x) => (x.id === u.id ? updated : x)) });
    } catch (e) {
      alert(getErrorMessage(e));
    }
  };

  return (
    <>
      <div className="toolbar">
        <input
          defaultValue={search}
          placeholder="Поиск по логину или email… (Enter)"
          onKeyDown={(e) => e.key === "Enter" && set({ search: e.currentTarget.value })}
        />
        <select value={role} onChange={(e) => set({ role: e.target.value })} aria-label="Роль">
          <option value="">Все роли</option>
          <option value="user">Пользователи</option>
          <option value="moderator">Модераторы</option>
        </select>
        <select value={ordering} onChange={(e) => set({ ordering: e.target.value })} aria-label="Сортировка">
          <option value="-date_joined">Новые</option>
          <option value="username">По логину</option>
          <option value="-attempts_count">Самые активные</option>
        </select>
      </div>
      {loading && <Loader />}
      <ErrorBox message={error} />
      {data && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Пользователь</th>
                <th>Регистрация</th>
                <th>Тестов</th>
                <th>Роль</th>
                <th>Активен</th>
              </tr>
            </thead>
            <tbody>
              {data.results.map((u) => (
                <tr key={u.id}>
                  <td>
                    <b>{u.username}</b>
                    <div className="muted small">{u.email}</div>
                  </td>
                  <td>{formatDate(u.date_joined)}</td>
                  <td>{u.attempts_count}</td>
                  <td>
                    <select
                      value={u.role}
                      disabled={u.id === me?.id}
                      onChange={(e) => update(u, { role: e.target.value as Role })}
                      aria-label="Роль"
                    >
                      <option value="user">Пользователь</option>
                      <option value="moderator">Модератор</option>
                    </select>
                  </td>
                  <td>
                    <input
                      type="checkbox"
                      checked={u.is_active}
                      disabled={u.id === me?.id}
                      onChange={(e) => update(u, { is_active: e.target.checked })}
                      aria-label="Активен"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={page} count={data.count} onChange={(p) => set({ page: p })} />}
    </>
  );
}
