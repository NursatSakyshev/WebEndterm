import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <>
      <header className="header">
        <div className="container header__inner">
          <Link to="/" className="logo">
            <span className="logo__mark">П</span> ПДД Тренажёр
          </Link>
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Меню">
            ☰
          </button>
          <nav className={`nav ${menuOpen ? "nav--open" : ""}`} key={location.pathname} onClick={() => setMenuOpen(false)}>
            <NavLink to="/questions">Вопросы</NavLink>
            {user ? (
              <>
                <NavLink to="/test/new">Пройти тест</NavLink>
                <NavLink to="/attempts">История</NavLink>
                <NavLink to="/mistakes">Ошибки</NavLink>
                <NavLink to="/saved">Закладки</NavLink>
                <NavLink to="/collections">Подборки</NavLink>
                <NavLink to="/stats">Статистика</NavLink>
                {user.role === "moderator" && <NavLink to="/admin">Модерация</NavLink>}
                <NavLink to="/profile" className="nav__user">
                  {user.username}
                </NavLink>
                <button className="btn btn--ghost btn--small" onClick={handleLogout}>
                  Выйти
                </button>
              </>
            ) : (
              <>
                <NavLink to="/trial">Пробный тест</NavLink>
                <NavLink to="/login">Войти</NavLink>
                <Link to="/register" className="btn btn--small">
                  Регистрация
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="container main">
        <Outlet />
      </main>
      <footer className="footer container muted small">
        Учебный тренажёр по ПДД РК. Вопросы основаны на ПДД РК и КоАП РК.
      </footer>
    </>
  );
}
