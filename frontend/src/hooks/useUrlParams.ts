import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Filters, search, sorting and page live in the URL query string,
 * so they survive a page reload and can be shared as a link.
 */
export function useUrlParams() {
  const [params, setParams] = useSearchParams();

  const get = useCallback((key: string, fallback = "") => params.get(key) ?? fallback, [params]);
  const getNumber = useCallback(
    (key: string, fallback: number) => {
      const n = Number(params.get(key));
      return Number.isFinite(n) && n > 0 ? n : fallback;
    },
    [params],
  );

  /** Update some params. Any change except `page` itself resets the page to 1. */
  const set = useCallback(
    (patch: Record<string, string | number | null | undefined>, opts: { replace?: boolean } = {}) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([k, v]) =>
            v === null || v === undefined || v === "" ? next.delete(k) : next.set(k, String(v)),
          );
          if (!("page" in patch)) next.delete("page");
          return next;
        },
        { replace: opts.replace },
      );
    },
    [setParams],
  );

  return { params, get, getNumber, set };
}
