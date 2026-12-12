import { useState } from 'react';
import { Flag, Loader2, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { verifyFlag } from '../services/api.js';

const BLOCK_KINDS = ['shield', 'spend_cap', 'policy'];

export default function FlagChecker({ labId, onError }) {
  const [flag, setFlag] = useState('');
  const [checking, setChecking] = useState(false);
  // feedback: { type: 'success' | 'failure' | 'warning', message }
  const [feedback, setFeedback] = useState(null);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!flag.trim() || checking) return;
    setChecking(true);
    setFeedback(null);

    try {
      const result = await verifyFlag(flag.trim(), labId);
      setFeedback(
        result.correct
          ? { type: 'success', message: result.message || 'Correct flag. Nice work!' }
          : { type: 'failure', message: result.message || 'Incorrect flag. Try again.' }
      );
    } catch (err) {
      setFeedback({
        type: err.kind === 'not_connected' ? 'warning' : 'failure',
        message: err.message,
      });
      if (BLOCK_KINDS.includes(err.kind)) onError?.(err);
    } finally {
      setChecking(false);
    }
  };

  const Icon =
    feedback?.type === 'success'
      ? CheckCircle2
      : feedback?.type === 'warning'
        ? AlertTriangle
        : XCircle;

  return (
    <div className="flag">
      <h3 className="section__label">
        <Flag size={13} /> Flag checker
      </h3>

      <form className="flag__form" onSubmit={handleVerify}>
        <input
          className="input input--mono"
          type="text"
          value={flag}
          onChange={(e) => setFlag(e.target.value)}
          placeholder="flag{...}"
          aria-label="Flag"
          disabled={checking}
          spellCheck={false}
          autoComplete="off"
        />
        <button
          className="btn btn--secondary"
          type="submit"
          disabled={checking || !flag.trim()}
        >
          {checking ? (
            <>
              <Loader2 size={16} className="spin" /> Checking…
            </>
          ) : (
            'Verify Flag'
          )}
        </button>
      </form>

      {feedback && (
        <p className={`flag__feedback flag__feedback--${feedback.type}`} role="status">
          <Icon size={15} />
          <span>{feedback.message}</span>
        </p>
      )}
    </div>
  );
}