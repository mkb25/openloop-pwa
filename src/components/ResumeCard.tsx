import { OpenLoopItem } from '../types';
import { formatDeadlineBadge } from '../utils/dates';
import { downloadIcs } from '../utils/ics';

interface ResumeCardProps {
  items: OpenLoopItem[];
  onJumpToView: (view: 'dev' | 'life') => void;
  onMarkDone: (id: string) => void;
  onMarkActive: (id: string) => void;
}

const CATEGORY_LABEL: Record<OpenLoopItem['category'], string> = {
  'dev-task': 'Dev Task',
  'side-project': 'Side Project',
  course: 'Course',
  book: 'Book',
};

export function ResumeCard({
  items,
  onJumpToView,
  onMarkDone,
  onMarkActive,
}: ResumeCardProps) {
  const candidates = items
    .filter((item) => item.status === 'paused' || item.status === 'active')
    .sort((a, b) => {
      if (a.status === 'paused' && b.status !== 'paused') return -1;
      if (b.status === 'paused' && a.status !== 'paused') return 1;
      const aDue = a.deadline ?? '9999-12-31';
      const bDue = b.deadline ?? '9999-12-31';
      return aDue.localeCompare(bDue);
    })
    .slice(0, 2);

  if (candidates.length === 0) return null;

  return (
    <section className="resume-card" aria-label="Pick up where you left off">
      <div className="resume-card__header">
        <span className="eyebrow">Pick up where you left off</span>
        <span className="resume-card__sub">
          Open loops waiting for your next 20 minutes
        </span>
      </div>

      <div className="resume-card__grid">
        {candidates.map((item) => {
          const due = formatDeadlineBadge(item.deadline);
          return (
            <article key={item.id} className="resume-slot">
              <div className="resume-slot__meta">
                <span className="pill pill--soft">{CATEGORY_LABEL[item.category]}</span>
                <span className={`pill pill--status-${item.status}`}>{item.status}</span>
                {due && (
                  <span
                    className={`pill ${
                      due.overdue ? 'pill--danger' : due.soon ? 'pill--warn' : 'pill--muted'
                    }`}
                  >
                    {due.label}
                  </span>
                )}
              </div>

              <button
                type="button"
                className="resume-slot__title"
                onClick={() => onJumpToView(item.view)}
              >
                {item.title}
              </button>

              {item.pauseNote ? (
                <p className="resume-slot__hook">“{item.pauseNote}”</p>
              ) : (
                <p className="resume-slot__hook resume-slot__hook--empty">
                  Add a one-line pause note so jumping back feels effortless.
                </p>
              )}

              <div className="resume-slot__actions">
                {item.status === 'paused' ? (
                  <button
                    type="button"
                    className="btn btn--xs btn--primary"
                    onClick={() => onMarkActive(item.id)}
                  >
                    Resume now
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn--xs btn--primary"
                    onClick={() => onJumpToView(item.view)}
                  >
                    Open in {item.view === 'dev' ? 'Dev' : 'Life'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--xs btn--ghost"
                  onClick={() => onMarkDone(item.id)}
                >
                  Mark done
                </button>
                {item.deadline && (
                  <button
                    type="button"
                    className="btn btn--xs btn--ghost"
                    onClick={() => downloadIcs(item)}
                    title="Export deadline to phone/desktop calendar (.ics)"
                  >
                    + Calendar (.ics)
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
