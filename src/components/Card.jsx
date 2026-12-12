export function Card({ icon: Icon, title, tag, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      <header className="card__header">
        <span className="card__icon">{Icon && <Icon size={16} />}</span>
        <h2 className="card__title">{title}</h2>
        {tag && <span className="chip">{tag}</span>}
      </header>
      <div className="card__body">{children}</div>
    </section>
  );
}

export function CardSkeleton({ lines = 6 }) {
  return (
    <div className="skeleton-stack" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="skeleton"
          style={{ width: `${95 - ((i * 13) % 40)}%` }}
        />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, text }) {
  return (
    <div className="empty">
      {Icon && <Icon size={22} />}
      <p>{text}</p>
    </div>
  );
}