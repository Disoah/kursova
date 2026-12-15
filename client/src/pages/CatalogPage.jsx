import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useDebounced, useTitle } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import IdeaCard from '../components/IdeaCard.jsx';
import Pagination from '../components/Pagination.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { plural } from '../utils/format.js';

const FILTER_KEYS = ['q', 'category', 'type', 'interest', 'occasion', 'relationship', 'priceMax', 'sort', 'page'];
const PRICE_LIMITS = [500, 1000, 2000, 5000, 10000];

export default function CatalogPage() {
  useTitle('Каталог ідей');
  const { meta } = useMeta();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') || '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const debouncedSearch = useDebounced(search);

  const query = Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) || undefined]));
  const { data, loading, error, reload } = useApi(() => api.ideas.list({ ...query, limit: 12 }), [params.toString()]);

  function updateParam(key, value) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === '' || value === undefined || value === null) next.delete(key);
        else next.set(key, value);
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace: key !== 'page' }
    );
  }

  useEffect(() => {
    if ((params.get('q') || '') !== debouncedSearch) updateParam('q', debouncedSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const activeFilters = FILTER_KEYS.filter((key) => !['sort', 'page'].includes(key) && params.get(key)).length;

  function resetFilters() {
    setSearch('');
    setParams({}, { replace: true });
  }

  const select = (key, labelText, options, emptyText = 'Усі') => (
    <div>
      <label className="form-label small fw-semibold" htmlFor={`filter-${key}`}>{labelText}</label>
      <select id={`filter-${key}`} className="form-select form-select-sm" value={params.get(key) || ''} onChange={(e) => updateParam(key, e.target.value)}>
        <option value="">{emptyText}</option>
        {options.map((o) => (
          <option key={o.key} value={o.key}>{o.icon ? `${o.icon} ` : ''}{o.label}</option>
        ))}
      </select>
    </div>
  );

  return (
    <>
      <PageHeader icon="🗂️" title="Каталог ідей" subtitle="Уся база подарунків із фільтрами, пошуком і сортуванням" />

      <div className="catalog-layout">
        <aside className={`filters ${filtersOpen ? 'filters--open' : ''}`} aria-label="Фільтри">
          <div className="filters__head">
            <strong>Фільтри {activeFilters > 0 && <span className="badge text-bg-primary">{activeFilters}</span>}</strong>
            <button type="button" className="btn btn-link btn-sm p-0" onClick={resetFilters} disabled={activeFilters === 0}>Скинути</button>
          </div>
          <div>
            <label className="form-label small fw-semibold" htmlFor="filter-q">Пошук</label>
            <input id="filter-q" type="search" className="form-control form-control-sm" placeholder="Назва або опис…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {select('category', 'Категорія', meta.categories)}
          {select('type', 'Тип подарунка', meta.types)}
          {select('interest', 'Інтерес', meta.interests)}
          {select('occasion', 'Привід', meta.occasions)}
          {select('relationship', 'Кому', meta.relationships)}
          {select('priceMax', 'Ціна', PRICE_LIMITS.map((p) => ({ key: String(p), label: `до ${p.toLocaleString('uk-UA')} ₴` })), 'Будь-яка')}
        </aside>

        <section>
          <div className="results-toolbar">
            <div className="d-flex align-items-center gap-2">
              <button type="button" className="btn btn-sm btn-outline-secondary d-lg-none" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
                ⚙️ Фільтри
              </button>
              {data && (
                <span className="text-body-secondary">
                  Знайдено {data.total} {plural(data.total, ['ідею', 'ідеї', 'ідей'])}
                </span>
              )}
            </div>
            <div className="d-flex align-items-center gap-2">
              <label htmlFor="catalog-sort" className="small text-body-secondary">Сортувати:</label>
              <select id="catalog-sort" className="form-select form-select-sm w-auto" value={params.get('sort') || 'popular'} onChange={(e) => updateParam('sort', e.target.value)}>
                <option value="popular">За популярністю</option>
                <option value="priceAsc">Спочатку дешевші</option>
                <option value="priceDesc">Спочатку дорожчі</option>
                <option value="newest">Нові</option>
                <option value="title">За назвою</option>
              </select>
            </div>
          </div>

          {loading && <Loader />}
          {error && <ErrorMessage error={error} onRetry={reload} />}
          {data && data.items.length === 0 && (
            <EmptyState
              title="Нічого не знайдено"
              text="Спробуйте змінити або скинути фільтри."
              action={<button type="button" className="btn btn-primary" onClick={resetFilters}>Скинути фільтри</button>}
            />
          )}
          {data && data.items.length > 0 && (
            <>
              <div className="idea-grid">
                {data.items.map((idea) => (
                  <IdeaCard key={idea.id} idea={idea} highlightInterests={params.get('interest') ? [params.get('interest')] : []} />
                ))}
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={(page) => updateParam('page', page)} />
            </>
          )}
        </section>
      </div>
    </>
  );
}
