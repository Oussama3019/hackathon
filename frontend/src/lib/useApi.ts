import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";

/** Tiny data-fetching hook: GET `path` whenever it changes, with a reload function. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const current = useRef(path);

  const load = useCallback(async () => {
    if (path === null) return;
    current.current = path;
    setLoading(true);
    setError(null);
    try {
      const result = await api<T>(path);
      if (current.current === path) setData(result);
    } catch (e: any) {
      if (current.current === path) setError(e.message);
    } finally {
      if (current.current === path) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, setData, error, loading, reload: load };
}
