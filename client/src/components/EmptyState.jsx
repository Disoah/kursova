export default function EmptyState({ icon = '🔍', title, text, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon" aria-hidden="true">{icon}</div>
      <h2 className="h5">{title}</h2>
      {text && <p className="text-body-secondary mb-3">{text}</p>}
      {action}
    </div>
  );
}
