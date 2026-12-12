import { AlertTriangle, CheckCircle2, ShieldX, XCircle, X } from 'lucide-react';

const VARIANTS = {
  blocked: ShieldX, // Prune Shield / Spend Cap / policy block
  error: XCircle, // API or network failure
  warning: AlertTriangle,
  success: CheckCircle2,
};

export default function PolicyAlert({ alert, onDismiss }) {
  if (!alert) return null;
  const Icon = VARIANTS[alert.type] ?? AlertTriangle;

  return (
    <div
      className={`alert alert--${alert.type}`}
      role={alert.type === 'success' ? 'status' : 'alert'}
    >
      <Icon size={20} className="alert__icon" />
      <div className="alert__content">
        <strong className="alert__title">{alert.title}</strong>
        <p className="alert__message">{alert.message}</p>
      </div>
      <button
        type="button"
        className="icon-btn"
        onClick={onDismiss}
        aria-label="Dismiss"
      >
        <X size={16} />
      </button>
    </div>
  );
}