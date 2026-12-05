import { useState, useEffect, useCallback, useRef } from "react";
import { apiRequest } from "../lib/api";

export function useOptimizedApi(url, options = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [error, setError] = useState(null);
  const { cache = true, cacheTime = 30000 } = options;
  const abortRef = useRef(null);

  const fetchData = useCallback(async (forceRefresh = false) => {
    if (!url) return null;

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest(url, {
        skipCache: forceRefresh || !cache,
        cacheTTL: cacheTime,
        signal: controller.signal,
      });
      setData(result);
      return result;
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError(err);
      }
      throw err;
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [url, cache, cacheTime]);

  useEffect(() => {
    fetchData().catch(() => {});
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    refetch: () => fetchData(true),
  };
}
