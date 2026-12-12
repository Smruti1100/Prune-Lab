import { ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react';

const STATUS = {
  guarded: { label: 'Prune Guarded', Icon: ShieldCheck },
  warning: { label: 'Prune Degraded', Icon: ShieldAlert },
  blocked: { label: 'Prune Blocked', Icon: ShieldX },
};

export default function Header({ status = 'guarded', stepCeiling }) {
  const { label, Icon } = STATUS[status] ?? STATUS.guarded;

  return (
    <header className="header">
      <div className="header__inner">
        <div className="brand">
          <span className="brand__mark">
            <ShieldCheck size={20} />
          </span>
          <span className="brand__name">Prune Lab</span>
        </div>

        <div className={`status-badge status-badge--${status}`} role="status">
          <Icon size={14} />
          <span>{label}</span>
          <span aria-hidden="true">•</span>
          <span>{stepCeiling}-Step Ceiling</span>
        </div>
      </div>
    </header>
  );
}