import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", password_confirm: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const onChange = (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.password_confirm) {
      setError("Пароли не совпадают");
      return;
    }
    setSubmitting(true);
    try {
      await register(form);
      navigate("/", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form" onSubmit={onSubmit}>
      <h1>Регистрация</h1>
      <label>
        Имя пользователя
        <input name="username" value={form.username} onChange={onChange} required autoComplete="username" />
      </label>
      <label>
        Email
        <input name="email" type="email" value={form.email} onChange={onChange} required autoComplete="email" />
      </label>
      <label>
        Пароль
        <input
          name="password"
          type="password"
          value={form.password}
          onChange={onChange}
          required
          minLength={8}
          autoComplete="new-password"
        />
      </label>
      <label>
        Повторите пароль
        <input
          name="password_confirm"
          type="password"
          value={form.password_confirm}
          onChange={onChange}
          required
          autoComplete="new-password"
        />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={submitting}>
        {submitting ? "Создаём…" : "Создать аккаунт"}
      </button>
      <p className="muted">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </form>
  );
}
