import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Keep it',
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="sm">
      <div className="flex gap-3">
        <button type="button" onClick={onClose} className="btn-secondary flex-1">
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="btn-danger flex-1"
        >
          {loading && <Spinner className="h-4 w-4" />}
          {loading ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
