import { createContext, useContext, useMemo } from 'react';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

const MetaContext = createContext(null);

/** Завантажує довідники (категорії, інтереси, приводи…) один раз для всього застосунку. */
export function MetaProvider({ children }) {
  const { data, loading, error, reload } = useApi(() => api.meta(), []);

  const value = useMemo(() => {
    if (!data) return null;
    const label = (group, key) => data[group]?.find((item) => item.key === key)?.label ?? key;
    const categoryIcon = (key) => data.categories.find((c) => c.key === key)?.icon ?? '🎁';
    return { meta: data, label, categoryIcon };
  }, [data]);

  if (loading) return <Loader fullPage text="Завантаження застосунку…" />;
  if (error) {
    return (
      <div className="container py-5">
        <ErrorMessage error={error} onRetry={reload} />
      </div>
    );
  }
  return <MetaContext.Provider value={value}>{children}</MetaContext.Provider>;
}

export const useMeta = () => useContext(MetaContext);
