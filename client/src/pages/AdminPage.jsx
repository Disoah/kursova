import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useDebounced, useTitle } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useFavorites } from '../context/FavoritesContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Pagination from '../components/Pagination.jsx';
import { ConfirmDialog } from '../components/Modal.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { formatPrice } from '../utils/format.js';

/** Керування базою ідей: перегляд у таблиці, пошук, редагування, видалення. */
export default function AdminPage() {
  useTitle('Керування ідеями');
  const { meta, label } = useMeta();
  const toast = useToast();
  const favorites = useFavorites();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounced(search);

  const { data, loading, error, reload } = useApi(
    () => api.ideas.list({ q, category, page, limit: 15, sort: 'newest' }),
    [q, category, page]
  );

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.ideas.remove(toDelete.id);
      toast.show(`Ідею «${toDelete.title}» видалено`, 'secondary');
      setToDelete(null);
      favorites.refresh();
      reload();
    } catch (err) {
      toast.show(err.message, 'danger');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        icon="🛠️"
        title="Керування ідеями"
        subtitle="Додавання, редагування та видалення ідей у базі знань генератора"
        actions={<Link to="/admin/new" className="btn btn-primary">+ Нова ідея</Link>}
      />

      <div className="admin-toolbar">
        <input type="search" className="form-control" placeholder="Пошук за назвою або описом…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Пошук" />
        <select className="form-select" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Категорія">
          <option value="">Усі категорії</option>
          {meta.categories.map((c) => (
            <option key={c.key} value={c.key}>{c.icon} {c.label}</option>
          ))}
        </select>
      </div>

      {loading && <Loader />}
      {error && <ErrorMessage error={error} onRetry={reload} />}
      {data && (
        <>
          <div className="table-responsive admin-table">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col" />
                  <th scope="col">Назва</th>
                  <th scope="col">Категорія</th>
                  <th scope="col">Ціна</th>
                  <th scope="col">Вік</th>
                  <th scope="col">Популярність</th>
                  <th scope="col" className="text-end">Дії</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((idea) => (
                  <tr key={idea.id}>
                    <td className="fs-4">{idea.icon}</td>
                    <td>
                      <Link to={`/ideas/${idea.id}`} className="fw-semibold">{idea.title}</Link>
                      <div className="small text-body-secondary">{label('types', idea.type)}</div>
                    </td>
                    <td>{label('categories', idea.category)}</td>
                    <td className="text-nowrap">{formatPrice(idea.priceMin, idea.priceMax)}</td>
                    <td className="text-nowrap">{idea.ageMin}–{idea.ageMax}</td>
                    <td>{idea.popularity}</td>
                    <td className="text-end text-nowrap">
                      <Link to={`/admin/edit/${idea.id}`} className="btn btn-sm btn-outline-secondary me-1">Редагувати</Link>
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setToDelete(idea)}>Видалити</button>
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-body-secondary py-4">Нічого не знайдено</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="small text-body-secondary mt-2">Усього записів: {data.total}</div>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}

      <ConfirmDialog
        show={toDelete !== null}
        title="Видалення ідеї"
        text={`Видалити ідею «${toDelete?.title}»? Вона також зникне з обраного.`}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
        busy={deleting}
      />
    </>
  );
}
