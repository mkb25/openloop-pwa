import { GroceryItem, GroceryWindow, OpenLoopItem, ViewId } from '../types';
import { formatDeadlineBadge, formatWindowRemaining } from '../utils/dates';
import { downloadIcs } from '../utils/ics';

interface HomeViewProps {
  windows: GroceryWindow[];
  groceryItems: GroceryItem[];
  openLoops: OpenLoopItem[];
  onToggleGrocery: (id: string) => void;
  onUpdateLoopStatus: (id: string, status: OpenLoopItem['status']) => void;
  onJumpToView: (view: ViewId) => void;
}

const CATEGORY_LABEL: Record<OpenLoopItem['category'], string> = {
  'dev-task': 'Dev',
  'side-project': 'Project',
  course: 'Course',
  book: 'Book',
};

export function HomeView({
  windows,
  groceryItems,
  openLoops,
  onToggleGrocery,
  onUpdateLoopStatus,
  onJumpToView,
}: HomeViewProps) {
  const windowMap = new Map(windows.map((w) => [w.id, w]));

  const pendingGroceries = groceryItems.filter((i) => !i.bought);
  const ongoing = openLoops.filter((i) => i.status === 'active');
  const paused = openLoops.filter((i) => i.status === 'paused');
  const blocked = openLoops.filter((i) => i.status === 'blocked');

  const deadlineNear = openLoops.filter((i) => {
    if (i.status === 'done' || i.status === 'blocked') return false;
    const badge = formatDeadlineBadge(i.deadline);
    return Boolean(badge && (badge.overdue || badge.soon));
  });

  function renderLoopRow(item: OpenLoopItem) {
    const due = formatDeadlineBadge(item.deadline);
    const isNear = Boolean(due && (due.overdue || due.soon) && item.status !== 'blocked');

    return (
      <article
        key={item.id}
        className={`home-item home-item--${item.status} ${isNear ? 'home-item--near' : ''}`}
      >
        <div className="home-item__top">
          <div className="home-item__meta">
            <span className={`pill pill--status-${item.status}`}>
              {item.status === 'active' ? 'Ongoing' : item.status}
            </span>
            <span className="pill pill--soft">{CATEGORY_LABEL[item.category]}</span>
            {due && item.status !== 'done' && (
              <span
                className={`pill ${
                  item.status === 'blocked'
                    ? 'pill--muted'
                    : due.overdue
                    ? 'pill--danger'
                    : due.soon
                    ? 'pill--warn'
                    : 'pill--muted'
                }`}
              >
                {due.label}
              </span>
            )}
          </div>
          <button
            type="button"
            className="text-link"
            onClick={() => onJumpToView(item.view)}
          >
            Open →
          </button>
        </div>

        <h3 className="home-item__title">{item.title}</h3>
        {item.pauseNote && <p className="home-item__note">{item.pauseNote}</p>}

        <div className="home-item__actions">
          {item.status === 'paused' && (
            <button
              type="button"
              className="btn btn--xs btn--primary"
              onClick={() => onUpdateLoopStatus(item.id, 'active')}
            >
              Resume
            </button>
          )}
          {item.status === 'active' && (
            <button
              type="button"
              className="btn btn--xs btn--secondary"
              onClick={() => onUpdateLoopStatus(item.id, 'paused')}
            >
              Pause
            </button>
          )}
          {item.status !== 'done' && (
            <button
              type="button"
              className="btn btn--xs btn--ghost"
              onClick={() => onUpdateLoopStatus(item.id, 'done')}
            >
              Done
            </button>
          )}
          {item.deadline && item.status !== 'done' && (
            <button
              type="button"
              className="btn btn--xs btn--ghost"
              onClick={() => downloadIcs(item)}
            >
              .ics
            </button>
          )}
        </div>
      </article>
    );
  }

  return (
    <section className="view-section">
      <div className="view-header">
        <div>
          <h1>Overview</h1>
          <p className="view-subtitle">
            Everything across groceries, dev work, and personal goals — grouped by urgency and state.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => onJumpToView('eod')}
        >
          Evening check-in
        </button>
      </div>

      <div className="stat-strip" aria-label="Summary counts">
        <div className={`stat-box ${deadlineNear.length > 0 ? 'stat-box--near' : ''}`}>
          <span className="stat-box__num">{deadlineNear.length}</span>
          <span className="stat-box__label">Deadline near</span>
        </div>
        <div className="stat-box stat-box--active">
          <span className="stat-box__num">{ongoing.length}</span>
          <span className="stat-box__label">Ongoing</span>
        </div>
        <div className="stat-box stat-box--paused">
          <span className="stat-box__num">{paused.length}</span>
          <span className="stat-box__label">Paused</span>
        </div>
        <div className="stat-box">
          <span className="stat-box__num">{pendingGroceries.length}</span>
          <span className="stat-box__label">Groceries left</span>
        </div>
        <div className="stat-box stat-box--blocked">
          <span className="stat-box__num">{blocked.length}</span>
          <span className="stat-box__label">Blocked / parked</span>
        </div>
      </div>

      {deadlineNear.length > 0 && (
        <div className="loop-group">
          <h2 className="group-heading group-heading--near">Deadline Near & Overdue</h2>
          <div className="home-grid">{deadlineNear.map(renderLoopRow)}</div>
        </div>
      )}

      <div className="home-split">
        <div className="loop-group">
          <div className="section-row">
            <h2 className="group-heading">Ongoing & Paused</h2>
            <span className="section-row__links">
              <button type="button" className="text-link" onClick={() => onJumpToView('dev')}>
                Dev
              </button>
              <button type="button" className="text-link" onClick={() => onJumpToView('life')}>
                Life
              </button>
            </span>
          </div>
          {[...ongoing, ...paused].length === 0 ? (
            <div className="panel empty-state">Nothing active or paused right now.</div>
          ) : (
            <div className="home-stack">{[...ongoing, ...paused].map(renderLoopRow)}</div>
          )}
        </div>

        <div className="loop-group">
          <div className="section-row">
            <h2 className="group-heading">Groceries</h2>
            <button
              type="button"
              className="text-link"
              onClick={() => onJumpToView('groceries')}
            >
              Manage →
            </button>
          </div>
          <div className="panel panel--tight">
            {pendingGroceries.length === 0 ? (
              <p className="empty-state">All grocery lists are caught up.</p>
            ) : (
              <ul className="checklist">
                {pendingGroceries.map((item) => {
                  const win = windowMap.get(item.windowId);
                  const rem = win ? formatWindowRemaining(win.endsAt) : null;
                  return (
                    <li key={item.id} className="checklist__row">
                      <label className="checklist__label">
                        <input
                          type="checkbox"
                          checked={item.bought}
                          onChange={() => onToggleGrocery(item.id)}
                        />
                        <span className="checklist__text">{item.name}</span>
                        {item.quantity && <span className="checklist__qty">{item.quantity}</span>}
                      </label>
                      {rem && (
                        <span className={`pill ${rem.urgent ? 'pill--warn' : 'pill--muted'}`}>
                          {rem.label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {blocked.length > 0 && (
            <div className="home-blocked-group">
              <h2 className="group-heading">Blocked / Parked</h2>
              <div className="home-stack">{blocked.map(renderLoopRow)}</div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
