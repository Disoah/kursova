import { useCallback, useEffect, useState } from 'react';

/**
 * Завантаження даних з API зі станами loading / error.
 * loader — функція, що повертає Promise; deps — залежності для повторного завантаження.
 */
export function useApi(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    loader()
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (!cancelled) setState({ data: null, loading: false, error });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback(
    (updater) => setState((prev) => ({ ...prev, data: typeof updater === 'function' ? updater(prev.data) : updater })),
    []
  );

  return { ...state, reload, setData };
}

/** Значення із затримкою (для пошуку під час введення). */
export function useDebounced(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** Встановлює заголовок вкладки браузера. */
export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Генератор ідей для подарунків` : 'Генератор ідей для подарунків';
  }, [title]);
}
