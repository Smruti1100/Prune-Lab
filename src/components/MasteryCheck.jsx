import { useState } from 'react';
import { GraduationCap, Eye, CheckCircle2, XCircle, ListChecks } from 'lucide-react';
import { Card, CardSkeleton, EmptyState } from './Card.jsx';

export default function MasteryCheck({ quiz, loading }) {
  // Parent remounts this component (via `key`) for each new lab, resetting state.
  const [selected, setSelected] = useState({});
  const [revealed, setRevealed] = useState(false);

  const hasQuiz = quiz && quiz.length > 0;
  const correctCount = hasQuiz
    ? quiz.filter((q) => selected[q.id] === q.answerIndex).length
    : 0;

  return (
    <Card icon={GraduationCap} title="Mastery Check">
      {loading ? (
        <CardSkeleton lines={8} />
      ) : !hasQuiz ? (
        <EmptyState icon={ListChecks} text="Quiz questions will appear here." />
      ) : (
        <>
          <div className="quiz">
            {quiz.map((q, qi) => (
              <fieldset className="question" key={q.id} disabled={revealed}>
                <legend className="question__text">
                  <span className="question__num">{qi + 1}.</span> {q.question}
                </legend>

                {q.options.map((opt, oi) => {
                  const isSelected = selected[q.id] === oi;
                  const isCorrect = revealed && oi === q.answerIndex;
                  const isWrong = revealed && isSelected && oi !== q.answerIndex;
                  return (
                    <label
                      key={oi}
                      className={[
                        'option',
                        isSelected ? 'option--selected' : '',
                        isCorrect ? 'option--correct' : '',
                        isWrong ? 'option--wrong' : '',
                      ].join(' ')}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        checked={isSelected}
                        onChange={() => setSelected((s) => ({ ...s, [q.id]: oi }))}
                      />
                      <span>{opt}</span>
                      {isCorrect && <CheckCircle2 size={15} className="option__mark" />}
                      {isWrong && <XCircle size={15} className="option__mark" />}
                    </label>
                  );
                })}

                {revealed && q.explanation && (
                  <p className="question__explanation">{q.explanation}</p>
                )}
              </fieldset>
            ))}
          </div>

          {revealed ? (
            <p className="quiz__score">
              Score: {correctCount} / {quiz.length}
            </p>
          ) : (
            <button
              className="btn btn--secondary btn--block"
              type="button"
              onClick={() => setRevealed(true)}
            >
              <Eye size={16} /> Reveal Answers
            </button>
          )}
        </>
      )}
    </Card>
  );
}