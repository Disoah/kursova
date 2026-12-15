import { useEffect } from 'react';

/** Модальне вікно на основі розмітки Bootstrap (без jQuery/Bootstrap JS). */
export default function Modal({ show, title, onClose, children, footer, size }) {
  useEffect(() => {
    if (!show) return undefined;
    const onKey = (event) => event.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('modal-open');
    };
  }, [show, onClose]);

  if (!show) return null;

  return (
    <>
      <div className="modal d-block" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
        <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${size ? `modal-${size}` : ''}`}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title h5">{title}</h2>
              <button type="button" className="btn-close" aria-label="Закрити" onClick={onClose} />
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </>
  );
}

/** Діалог підтвердження небезпечної дії (видалення, очищення). */
export function ConfirmDialog({ show, title = 'Підтвердження', text, confirmText = 'Видалити', onConfirm, onCancel, busy }) {
  return (
    <Modal
      show={show}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
            Скасувати
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Зачекайте…' : confirmText}
          </button>
        </>
      }
    >
      <p className="mb-0">{text}</p>
    </Modal>
  );
}
