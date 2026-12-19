import { useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { collectionsApi } from "../api/collections";
import type { Collection } from "../types";

export default function AddToCollection({ questionId }: { questionId: number }) {
  const [open, setOpen] = useState(false);
  const [collections, setCollections] = useState<Collection[] | null>(null);
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");

  const openPicker = async () => {
    setOpen(true);
    setMessage("");
    if (collections === null) {
      try {
        const list = await collectionsApi.all();
        setCollections(list);
        if (list[0]) setSelected(String(list[0].id));
      } catch (e) {
        setMessage(getErrorMessage(e));
      }
    }
  };

  const add = async () => {
    if (!selected) return;
    try {
      await collectionsApi.addQuestion(Number(selected), questionId);
      setMessage("Добавлено ✓");
    } catch (e) {
      setMessage(getErrorMessage(e));
    }
  };

  if (!open) {
    return (
      <button className="btn btn--ghost btn--small" onClick={openPicker}>
        + В подборку
      </button>
    );
  }

  return (
    <span className="inline-picker">
      {collections && collections.length === 0 ? (
        <span className="muted">
          Нет подборок — <Link to="/collections">создайте</Link>
        </span>
      ) : (
        <>
          <select value={selected} onChange={(e) => setSelected(e.target.value)}>
            {collections?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button className="btn btn--small" onClick={add}>
            Добавить
          </button>
        </>
      )}
      <button className="btn btn--ghost btn--small" onClick={() => setOpen(false)}>
        ✕
      </button>
      {message && <span className="muted small">{message}</span>}
    </span>
  );
}
