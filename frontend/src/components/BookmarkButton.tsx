import { useState } from "react";
import { getErrorMessage } from "../api/client";
import { savedApi } from "../api/saved";

interface Props {
  questionId: number;
  savedId: number | null;
  onChange: (savedId: number | null) => void;
}

export default function BookmarkButton({ questionId, savedId, onChange }: Props) {
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      if (savedId) {
        await savedApi.remove(savedId);
        onChange(null);
      } else {
        onChange((await savedApi.create(questionId)).id);
      }
    } catch (e) {
      alert(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button className={`btn btn--small ${savedId ? "" : "btn--ghost"}`} onClick={toggle} disabled={busy}>
      {savedId ? "★ В закладках" : "☆ В закладки"}
    </button>
  );
}
