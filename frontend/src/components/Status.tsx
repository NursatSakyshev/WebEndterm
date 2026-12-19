import type { ReactNode } from "react";

export function Loader() {
  return <p className="muted">Загрузка…</p>;
}

export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return <p className="error" role="alert">{message}</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
