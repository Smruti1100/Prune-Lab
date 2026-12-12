import { BookOpenText, Crosshair } from 'lucide-react';
import { Card, CardSkeleton, EmptyState } from './Card.jsx';

function Section({ label, children }) {
  if (!children || (Array.isArray(children) && children.length === 0)) return null;
  return (
    <div className="section">
      <h3 className="section__label">{label}</h3>
      {children}
    </div>
  );
}

export default function AttackBriefing({ briefing, loading }) {
  return (
    <Card icon={BookOpenText} title="Attack Briefing" tag={briefing?.category}>
      {loading ? (
        <CardSkeleton lines={9} />
      ) : !briefing ? (
        <EmptyState
          icon={Crosshair}
          text="Generate a lab to see the vulnerability briefing."
        />
      ) : (
        <>
          <h3 className="briefing__name">{briefing.name}</h3>

          <Section label="Explanation">
            <p className="text">{briefing.explanation}</p>
          </Section>
          <Section label="How it works">
            <p className="text">{briefing.howItWorks}</p>
          </Section>
          <Section label="Potential impact">
            <p className="text">{briefing.impact}</p>
          </Section>
          <Section label="Security information">
            {briefing.securityInfo?.length > 0 && (
              <ul className="list">
                {briefing.securityInfo.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            )}
          </Section>
        </>
      )}
    </Card>
  );
}