import { useEffect, useState } from 'react';
import Modal from '@/components/Modal';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'primary' | 'danger';
  loading?: boolean;
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  loading = false,
  isLoading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState('');
  const busy = loading || isLoading;
  const requiresMatch = Boolean(confirmText);
  const canConfirm = !busy && (!requiresMatch || typed === confirmText);

  useEffect(() => {
    if (!isOpen) setTyped('');
  }, [isOpen]);

  const confirmClasses =
    variant === 'danger'
      ? 'inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:opacity-50'
      : 'btn-primary !px-4 !py-2';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="btn-secondary !px-4 !py-2"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => void onConfirm()}
            className={confirmClasses}
          >
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-slate-600">{message}</p>
      {requiresMatch && (
        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-medium text-slate-600">
            Type <span className="font-mono font-semibold text-slate-900">{confirmText}</span> to confirm
          </label>
          <input
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={confirmText}
            className="input-field font-mono text-sm"
            autoComplete="off"
          />
        </div>
      )}
    </Modal>
  );
}

