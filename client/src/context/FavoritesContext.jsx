import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { useToast } from './ToastContext.jsx';

const FavoritesContext = createContext(null);

/** Глобальний стан обраних ідей: використовується кнопкою «серце» в усіх картках. */
export function FavoritesProvider({ children }) {
  const [ids, setIds] = useState(() => new Set());
  const [pending, setPending] = useState(() => new Set());
  const [loaded, setLoaded] = useState(false);
  const toast = useToast();

  const refresh = useCallback(async () => {
    try {
      const list = await api.favorites.list();
      setIds(new Set(list.map((fav) => fav.ideaId)));
      setLoaded(true);
    } catch {
      /* сервер недоступний — залишаємо поточний стан */
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = useCallback(
    async (idea) => {
      if (pending.has(idea.id)) return;
      setPending((prev) => new Set(prev).add(idea.id));
      const wasFavorite = ids.has(idea.id);
      try {
        if (wasFavorite) {
          await api.favorites.remove(idea.id);
          setIds((prev) => {
            const next = new Set(prev);
            next.delete(idea.id);
            return next;
          });
          toast.show(`«${idea.title}» прибрано з обраного`, 'secondary');
        } else {
          await api.favorites.add(idea.id);
          setIds((prev) => new Set(prev).add(idea.id));
          toast.show(`«${idea.title}» додано в обране`, 'success');
        }
      } catch (error) {
        toast.show(error.message, 'danger');
      } finally {
        setPending((prev) => {
          const next = new Set(prev);
          next.delete(idea.id);
          return next;
        });
      }
    },
    [ids, pending, toast]
  );

  const value = useMemo(
    () => ({ isFavorite: (id) => ids.has(id), isPending: (id) => pending.has(id), toggle, count: ids.size, loaded, refresh }),
    [ids, pending, toggle, loaded, refresh]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export const useFavorites = () => useContext(FavoritesContext);
