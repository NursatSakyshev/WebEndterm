import { NavLink, Outlet } from "react-router-dom";

export default function AdminPage() {
  return (
    <section>
      <h1>Модерация</h1>
      <nav className="tabs">
        <NavLink to="/admin/categories">Темы</NavLink>
        <NavLink to="/admin/users">Пользователи</NavLink>
        <NavLink to="/questions/new">+ Новый вопрос</NavLink>
      </nav>
      <Outlet />
    </section>
  );
}
