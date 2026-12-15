import { Link } from 'react-router-dom';
import { useTitle } from '../hooks/useApi.js';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFoundPage() {
  useTitle('Сторінку не знайдено');
  return (
    <EmptyState
      icon="🧭"
      title="Сторінку не знайдено (404)"
      text="Можливо, посилання застаріло або в адресі є помилка."
      action={<Link to="/" className="btn btn-primary">На головну</Link>}
    />
  );
}
