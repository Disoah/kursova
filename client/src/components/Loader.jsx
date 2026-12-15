export default function Loader({ text = 'Завантаження…', fullPage = false }) {
  return (
    <div className={`loader ${fullPage ? 'loader--full' : ''}`} role="status">
      <div className="spinner-border text-primary" aria-hidden="true" />
      <span className="text-body-secondary">{text}</span>
    </div>
  );
}
