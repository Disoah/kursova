export default function ErrorMessage({ error, onRetry }) {
  const details = error?.details || [];
  return (
    <div className="alert alert-danger d-flex flex-column gap-2" role="alert">
      <strong>{error?.message || 'Сталася помилка'}</strong>
      {details.length > 0 && (
        <ul className="mb-0 small">
          {details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
      {onRetry && (
        <div>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>
            Спробувати ще раз
          </button>
        </div>
      )}
    </div>
  );
}
