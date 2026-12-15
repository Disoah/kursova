import { useMeta } from '../context/MetaContext.jsx';

/**
 * Список міток (інтереси, приводи, стосунки…) з підписами з довідника.
 * highlight — ключі, які треба виділити (наприклад, збіг з інтересами з анкети).
 */
export default function TagList({ group, keys = [], highlight = [], max, className = '' }) {
  const { label } = useMeta();
  if (!keys.length) return null;
  const visible = max ? keys.slice(0, max) : keys;
  const hidden = keys.length - visible.length;

  return (
    <ul className={`tag-list ${className}`}>
      {visible.map((key) => (
        <li key={key} className={`tag ${highlight.includes(key) ? 'tag--match' : ''}`}>
          {label(group, key)}
        </li>
      ))}
      {hidden > 0 && <li className="tag tag--more">+{hidden}</li>}
    </ul>
  );
}
