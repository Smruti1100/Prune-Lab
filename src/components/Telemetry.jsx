import { useState } from 'react';
import { Activity, Coins, Fingerprint, Copy, Check } from 'lucide-react';

function formatCost(value) {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'number') return `$${value.toFixed(3)}`;
  return String(value).startsWith('$') ? String(value) : `$${value}`;
}

export default function Telemetry({ telemetry, source }) {
  const [copied, setCopied] = useState(false);
  const signature = telemetry?.receiptSignature;

  const copySignature = async () => {
    try {
      await navigator.clipboard.writeText(signature);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <footer className="telemetry">
      <div className="telemetry__head">
        <span className="telemetry__title">Prune Telemetry</span>
        {source === 'mock' && <span className="chip chip--warning">mock data</span>}
      </div>

      <dl className="telemetry__grid">
        <div className="metric">
          <dt>
            <Activity size={13} /> steps_executed
          </dt>
          <dd>{telemetry?.stepsExecuted ?? '—'}</dd>
        </div>

        <div className="metric">
          <dt>
            <Coins size={13} /> total_cost_usd
          </dt>
          <dd>{formatCost(telemetry?.totalCostUsd)}</dd>
        </div>

        <div className="metric metric--wide">
          <dt>
            <Fingerprint size={13} /> receipt_signature
          </dt>
          <dd className="metric__signature">
            <span>{signature || '—'}</span>
            {signature && (
              <button
                type="button"
                className="icon-btn"
                onClick={copySignature}
                aria-label="Copy receipt signature"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            )}
          </dd>
        </div>
      </dl>
    </footer>
  );
}