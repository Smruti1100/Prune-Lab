import { Search, Sparkles, Loader2 } from 'lucide-react';

const PRESETS = [
  'SQL Injection',
  'Cross-Site Scripting (XSS)',
  'Buffer Overflow',
  'JWT Forgery',
];

export default function TopicInput({ topic, onTopicChange, onSubmit, loading }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <section className="topic">
      <h1 className="topic__heading">What do you want to break today?</h1>
      <p className="topic__sub">
        Enter a cybersecurity topic to generate a hands-on vulnerability lab.
      </p>

      <form className="topic__form" onSubmit={handleSubmit}>
        <div className="input-wrap">
          <Search size={16} className="input-wrap__icon" />
          <input
            className="input input--with-icon"
            type="text"
            value={topic}
            onChange={(e) => onTopicChange(e.target.value)}
            placeholder="e.g. SQL Injection"
            aria-label="Cybersecurity topic"
            disabled={loading}
          />
        </div>
        <button
          className="btn btn--primary"
          type="submit"
          disabled={loading || !topic.trim()}
        >
          {loading ? (
            <>
              <Loader2 size={16} className="spin" /> Generating…
            </>
          ) : (
            <>
              <Sparkles size={16} /> Generate Lab
            </>
          )}
        </button>
      </form>

      <div className="pills" role="group" aria-label="Preset topics">
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className={`pill ${topic === preset ? 'pill--active' : ''}`}
            onClick={() => onTopicChange(preset)}
            disabled={loading}
          >
            {preset}
          </button>
        ))}
      </div>
    </section>
  );
}