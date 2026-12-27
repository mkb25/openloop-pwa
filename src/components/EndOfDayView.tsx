import { GroceryItem, GroceryWindow, OpenLoopItem } from '../types';
import { formatDeadlineBadge, formatWindowRemaining } from '../utils/dates';
import { downloadIcs } from '../utils/ics';

interface EndOfDayViewProps {
  windows: GroceryWindow[];
  groceryItems: GroceryItem[];
  openLoops: OpenLoopItem[];
  eodHour: number;
  onChangeEodHour: (hour: number) => void;
  onBack: () => void;
  onToggleGrocery: (id: string) => void;
  onUpdateLoopStatus: (id: string, status: OpenLoopItem['status']) => void;
  onJumpToView: (view: 'groceries' | 'dev' | 'life') => void;
}

const CATEGORY_LABEL: Record<OpenLoopItem['category'], string> = {
  'dev-task': 'Dev task',
  'side-project': 'Side project',
  course: 'Course',
  book: 'Book',
};

export function EndOfDayView({
  windows,
  groceryItems,
  openLoops,
  eodHour,
  onChangeEodHour,
  onBack,
  onToggleGrocery,
  onUpdateLoopStatus,
  onJumpToView,
}: EndOfDayViewProps) {
  const windowMap = new Map(windows.map((w) => [w.id, w]));

  const pendingGroceries = groceryItems.filter((item) => !item.bought);
  const pendingDev = openLoops.filter(
    (item) => item.view === 'dev' && (item.status === 'active' || item.status === 'paused')
  );
  const pendingLife = openLoops.filter(
    (item) => item.view === 'life' && (item.status === 'active' || item.status === 'paused')
  );
  const parkedBlocked = openLoops.filter((item) => item.status === 'blocked');

  const totalPending = pendingGroceries.length + pendingDev.length + pendingLife.length;

  return (
    <section className="eod-surface" aria-label="End of Day Check-In">
      <header className="eod-hero">
        <div className="eod-hero__top">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button type="button" className="eod-btn" onClick={onBack}>
              ← Back
            </button>
            <span className="eod-eyebrow">Evening Check-In · Distinct Dusk Mode</span>
          </div>
          <label className="eod-hour-picker">
            <span>Banner after</span>
            <select
              value={eodHour}
              onChange={(e) => onChangeEodHour(Number(e.target.value))}
              aria-label="End of day reminder hour"
            >
              {[16, 17, 18, 19, 20, 21, 22].map((h) => (
                <option key={h} value={h}>
                  {h > 12 ? `${h - 12}:00 PM` : `${h}:00 PM`}
                </option>
              ))}
            </select>
          </label>
        </div>
        <h1>Before you close the laptop</h1>
        <p className="eod-subtitle">
          {totalPending === 0
            ? 'Clear slate tonight. Everything active is either bought, wrapped, or safely parked.'
            : `${totalPending} open item${totalPending === 1 ? '' : 's'} still waiting across groceries, dev, and personal goals — pick one calm win, or park what should wait.`}
        </p>
      </header>

      <div className="eod-grid">
        <article className="eod-panel">
          <div className="eod-panel__head">
            <h2>Pending Groceries</h2>
            <button
              type="button"
              className="eod-link"
              onClick={() => onJumpToView('groceries')}
            >
              Open list →
            </button>
          </div>
          {pendingGroceries.length === 0 ? (
            <p className="eod-empty">All grocery cycles look caught up.</p>
          ) : (
            <ul className="eod-list">
              {pendingGroceries.map((item) => {
                const win = windowMap.get(item.windowId);
                const rem = win ? formatWindowRemaining(win.endsAt) : null;
                return (
                  <li key={item.id} className="eod-row">
                    <label className="eod-check">
                      <input
                        type="checkbox"
                        checked={item.bought}
                        onChange={() => onToggleGrocery(item.id)}
                      />
                      <span>
                        <strong>{item.name}</strong>
                        {item.quantity ? ` (${item.quantity})` : ''}
                      </span>
                    </label>
                    {rem && (
                      <span className={`eod-badge ${rem.urgent ? 'eod-badge--amber' : ''}`}>
                        {rem.label}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        <article className="eod-panel">
          <div className="eod-panel__head">
            <h2>Dev Tasks Left Open</h2>
            <button type="button" className="eod-link" onClick={() => onJumpToView('dev')}>
              Open dev →
            </button>
          </div>
          {pendingDev.length === 0 ? (
            <p className="eod-empty">No urgent dev loops left hanging tonight.</p>
          ) : (
            <ul className="eod-card-list">
              {pendingDev.map((item) => {
                const due = formatDeadlineBadge(item.deadline);
                return (
                  <li key={item.id} className="eod-item">
                    <div className="eod-item__top">
                      <strong>{item.title}</strong>
                      {due && (
                        <span
                          className={`eod-badge ${
                            due.overdue ? 'eod-badge--coral' : 'eod-badge--amber'
                          }`}
                        >
                          {due.label}
                        </span>
                      )}
                    </div>
                    {item.pauseNote && <p className="eod-hook">“{item.pauseNote}”</p>}
                    <div className="eod-actions">
                      <button
                        type="button"
                        className="eod-btn eod-btn--amber"
                        onClick={() => onUpdateLoopStatus(item.id, 'done')}
                      >
                        Done
                      </button>
                      <button
                        type="button"
                        className="eod-btn"
                        onClick={() => onUpdateLoopStatus(item.id, 'blocked')}
                      >
                        Park (blocked)
                      </button>
                      {item.deadline && (
                        <button
                          type="button"
                          className="eod-btn"
                          onClick={() => downloadIcs(item)}
                        >
                          .ics
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        <article className="eod-panel eod-panel--wide">
          <div className="eod-panel__head">
            <h2>Books, Courses & Side Projects</h2>
            <button type="button" className="eod-link" onClick={() => onJumpToView('life')}>
              Open life →
            </button>
          </div>
          {pendingLife.length === 0 ? (
            <p className="eod-empty">Every personal goal is either complete or intentionally parked.</p>
          ) : (
            <div className="eod-life-grid">
              {pendingLife.map((item) => {
                const due = formatDeadlineBadge(item.deadline);
                return (
                  <div key={item.id} className="eod-item">
                    <div className="eod-item__top">
                      <span className="eod-badge">{CATEGORY_LABEL[item.category]}</span>
                      {due && (
                        <span
                          className={`eod-badge ${
                            due.overdue ? 'eod-badge--coral' : 'eod-badge--amber'
                          }`}
                        >
                          {due.label}
                        </span>
                      )}
                    </div>
                    <h3 className="eod-item__title">{item.title}</h3>
                    {item.pauseNote && <p className="eod-hook">“{item.pauseNote}”</p>}
                    <div className="eod-actions">
                      <button
                        type="button"
                        className="eod-btn eod-btn--amber"
                        onClick={() => onUpdateLoopStatus(item.id, 'active')}
                      >
                        Give it 20 min
                      </button>
                      <button
                        type="button"
                        className="eod-btn"
                        onClick={() => onUpdateLoopStatus(item.id, 'done')}
                      >
                        Complete
                      </button>
                      {item.deadline && (
                        <button
                          type="button"
                          className="eod-btn"
                          onClick={() => downloadIcs(item)}
                        >
                          + Calendar (.ics)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </div>

      <footer className="eod-parked-note">
        <strong>{parkedBlocked.length}</strong> blocked/parked item
        {parkedBlocked.length === 1 ? '' : 's'} intentionally held out of tonight&apos;s reminder queue — safe, not abandoned.
      </footer>
    </section>
  );
}
