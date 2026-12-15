import { useFavorites } from '../context/FavoritesContext.jsx';

/** Кнопка «серце» для додавання ідеї в обране. */
export default function FavoriteButton({ idea, withText = false, className = '' }) {
  const { isFavorite, isPending, toggle } = useFavorites();
  const active = isFavorite(idea.id);
  const text = active ? 'В обраному' : 'В обране';

  return (
    <button
      type="button"
      className={`fav-btn ${active ? 'fav-btn--active' : ''} ${withText ? 'fav-btn--text' : ''} ${className}`}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle(idea);
      }}
      disabled={isPending(idea.id)}
      aria-pressed={active}
      aria-label={active ? `Прибрати «${idea.title}» з обраного` : `Додати «${idea.title}» в обране`}
      title={text}
    >
      <span aria-hidden="true">{active ? '♥' : '♡'}</span>
      {withText && <span>{text}</span>}
    </button>
  );
}
