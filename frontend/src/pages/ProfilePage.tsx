import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../api/auth";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: user?.email ?? "",
    first_name: user?.first_name ?? "",
    last_name: user?.last_name ?? "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!user) return null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      setUser(await authApi.updateMe(form));
      setMessage("Сохранено");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const deleteAccount = async () => {
    if (!confirm("Удалить аккаунт вместе с историей, закладками и подборками? Это нельзя отменить.")) return;
    try {
      await authApi.deleteMe();
      await logout().catch(() => undefined);
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form className="form" onSubmit={onSubmit}>
      <h1>Профиль</h1>
      <p className="muted">
        {user.username} · {user.role === "moderator" ? "модератор" : "пользователь"}
      </p>
      <label>
        Email
        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </label>
      <label>
        Имя
        <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
      </label>
      <label>
        Фамилия
        <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
      </label>
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}
      <button className="btn">Сохранить</button>
      <hr />
      <button type="button" className="btn btn--danger" onClick={deleteAccount}>
        Удалить аккаунт
      </button>
    </form>
  );
}
