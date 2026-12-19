interface Props {
  page: number;
  count: number;
  pageSize?: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, count, pageSize = 10, onChange }: Props) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Страницы">
      <button className="btn btn--ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ← Назад
      </button>
      <span className="muted">
        {page} из {pages}
      </span>
      <button className="btn btn--ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Вперёд →
      </button>
    </nav>
  );
}
