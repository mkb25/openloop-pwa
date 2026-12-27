import { FormEvent, useState } from 'react';
import { OpenLoopCategory, OpenLoopItem, OpenLoopStatus } from '../types';
import { formatDeadlineBadge } from '../utils/dates';
import { downloadIcs } from '../utils/ics';

interface OpenLoopViewProps {
  view: 'dev' | 'life';
  title: string;
  subtitle: string;
  items: OpenLoopItem[];
  onAdd: (draft: {
    view: 'dev' | 'life';
    category: OpenLoopCategory;
    title: string;
    status: OpenLoopStatus;
    pauseNote: string;
    deadline?: string;
  }) => void;
  onUpdate: (
    id: string,
    patch: Partial<Pick<OpenLoopItem, 'status' | 'pauseNote' | 'deadline' | 'title'>>
  ) => void;
  onDelete: (id: string) => void;
}

const STATUSES: { value: OpenLoopStatus; label: string; hint: string }[] = [
  { value: 'active', label: 'Active', hint: 'Currently in motion' },
  { value: 'paused', label: 'Paused', hint: 'Stepped away — resume soon' },
  { value: 'blocked', label: 'Blocked', hint: 'Parked until time/requirements open up (not abandoned)' },
  { value: 'done', label: 'Done', hint: 'Completed' },
];

const LIFE_CATEGORIES: { value: OpenLoopCategory; label: string }[] = [
  { value: 'book', label: 'Book' },
  { value: 'course', label: 'Course' },
  { value: 'side-project', label: 'Side project' },
];

const CATEGORY_BADGE: Record<OpenLoopCategory, string> = {
  'dev-task': 'Dev task',
  'side-project': 'Side project',
  course: 'Course',
  book: 'Book',
};

export function OpenLoopView({
  view,
  title,
  subtitle,
  items,
  onAdd,
  onUpdate,
  onDelete,
}: OpenLoopViewProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<OpenLoopCategory>(
    view === 'dev' ? 'dev-task' : 'book'
  );
  const [newStatus, setNewStatus] = useState<OpenLoopStatus>('active');
  const [newPauseNote, setNewPauseNote] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [draftDeadline, setDraftDeadline] = useState('');
  const [showBlocked, setShowBlocked] = useState(true);
  const [showDone, setShowDone] = useState(false);

  const visible = items.filter((item) => item.view === view);
  const activeOrPaused = visible.filter((i) => i.status === 'active' || i.status === 'paused');
  const blocked = visible.filter((i) => i.status === 'blocked');
  const done = visible.filter((i) => i.status === 'done');

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAdd({
      view,
      category: view === 'dev' ? 'dev-task' : newCategory,
      title: newTitle.trim(),
      status: newStatus,
      pauseNote: newPauseNote.trim(),
      deadline: newDeadline || undefined,
    });
    setNewTitle('');
    setNewPauseNote('');
    setNewDeadline('');
    setNewStatus('active');
    setShowAdd(false);
  }

  function startEdit(item: OpenLoopItem) {
    setEditingId(item.id);
    setDraftNote(item.pauseNote);
    setDraftDeadline(item.deadline ?? '');
  }

  function saveEdit(id: string) {
    onUpdate(id, {
      pauseNote: draftNote.trim(),
      deadline: draftDeadline || undefined,
    });
    setEditingId(null);
  }

  function renderCard(item: OpenLoopItem) {
    const due = formatDeadlineBadge(item.deadline);
    const isEditing = editingId === item.id;

    return (
      <article
        key={item.id}
        className={`loop-card loop-card--${item.view} loop-card--cat-${item.category} loop-card--${item.status}`}
      >
        <div className="loop-card__top">
          <div className="loop-card__badges">
            <span className="pill pill--soft">{CATEGORY_BADGE[item.category]}</span>
            <span className={`pill pill--status-${item.status}`}>{item.status}</span>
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
            className="icon-btn"
            onClick={() => onDelete(item.id)}
            aria-label={`Delete ${item.title}`}
          >
            ×
          </button>
        </div>

        <h3 className="loop-card__title">{item.title}</h3>

        {isEditing ? (
          <div className="loop-editor">
            <label className="field">
              <span>Where I left off / hook note</span>
              <input
                type="text"
                placeholder="e.g., Page 84 — just met the rival, or waiting on API spec"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                autoFocus
              />
            </label>
            <div className="form-row">
              <label className="field field--narrow">
                <span>Deadline (optional)</span>
                <input
                  type="date"
                  value={draftDeadline}
                  onChange={(e) => setDraftDeadline(e.target.value)}
                />
              </label>
              <div className="loop-editor__buttons">
                <button
                  type="button"
                  className="btn btn--xs btn--primary"
                  onClick={() => saveEdit(item.id)}
                >
                  Save note
                </button>
                <button
                  type="button"
                  className="btn btn--xs btn--ghost"
                  onClick={() => setEditingId(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className={`loop-card__note ${!item.pauseNote ? 'loop-card__note--empty' : ''}`}>
            {item.pauseNote
              ? `“${item.pauseNote}”`
              : item.status === 'blocked'
              ? 'No reason logged yet — jot what you are waiting on.'
              : 'No pause note yet — record where you stopped so restarting is easy.'}
          </p>
        )}

        <div className="loop-card__controls">
          <div className="status-strip" role="group" aria-label={`Status for ${item.title}`}>
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                title={s.hint}
                className={`status-chip ${
                  item.status === s.value ? `status-chip--${s.value}` : ''
                }`}
                onClick={() => onUpdate(item.id, { status: s.value })}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="loop-card__right-actions">
            {!isEditing && (
              <button
                type="button"
                className="btn btn--xs btn--ghost"
                onClick={() => startEdit(item)}
              >
                Edit note / due
              </button>
            )}
            {item.deadline && item.status !== 'done' && (
              <button
                type="button"
                className="btn btn--xs btn--secondary"
                onClick={() => downloadIcs(item)}
              >
                + Calendar (.ics)
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <section className="view-section">
      <div className="view-header">
        <div>
          <h1>{title}</h1>
          <p className="view-subtitle">{subtitle}</p>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setShowAdd((v) => !v)}
        >
          {showAdd ? 'Close' : view === 'dev' ? '+ Add dev task' : '+ Add book / course / project'}
        </button>
      </div>

      {showAdd && (
        <form className="panel panel--accent inline-stack" onSubmit={handleCreate}>
          <div className="form-row">
            <label className="field">
              <span>Title</span>
              <input
                type="text"
                required
                placeholder={
                  view === 'dev'
                    ? 'e.g., Fix CI flaky integration test'
                    : 'e.g., Designing Data-Intensive Applications'
                }
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </label>
            {view === 'life' && (
              <label className="field field--narrow">
                <span>Type</span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as OpenLoopCategory)}
                >
                  {LIFE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <label className="field">
            <span>Pause note / curiosity hook (optional)</span>
            <input
              type="text"
              placeholder={
                view === 'dev'
                  ? 'Where you stopped or what is blocking this...'
                  : 'e.g., Chapter 4 — curious how SSTables handle compaction'
              }
              value={newPauseNote}
              onChange={(e) => setNewPauseNote(e.target.value)}
            />
          </label>

          <div className="form-row">
            <label className="field field--narrow">
              <span>Initial status</span>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as OpenLoopStatus)}
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label} — {s.hint}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field--narrow">
              <span>Target deadline (optional)</span>
              <input
                type="date"
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
              />
            </label>
            <div className="loop-editor__buttons">
              <button type="submit" className="btn btn--primary">
                Save item
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="loop-group">
        <h2 className="group-heading">
          Active & Paused <span className="count-badge">{activeOrPaused.length}</span>
        </h2>
        {activeOrPaused.length === 0 ? (
          <div className="panel empty-state">Nothing active right now — add something above.</div>
        ) : (
          <div className={`loop-grid ${view === 'dev' ? 'loop-grid--dev' : 'loop-grid--life'}`}>{activeOrPaused.map(renderCard)}</div>
        )}
      </div>

      <div className="loop-group">
        <button
          type="button"
          className="collapse-heading"
          onClick={() => setShowBlocked((v) => !v)}
        >
          <span>
            Blocked / Parked <span className="count-badge count-badge--slate">{blocked.length}</span>
          </span>
          <span className="collapse-heading__hint">
            Waiting on requirements or time — not abandoned, won&apos;t nag tonight {showBlocked ? '▾' : '▸'}
          </span>
        </button>
        {showBlocked &&
          (blocked.length === 0 ? (
            <p className="muted-line">No parked items right now.</p>
          ) : (
            <div className={`loop-grid ${view === 'dev' ? 'loop-grid--dev' : 'loop-grid--life'}`}>{blocked.map(renderCard)}</div>
          ))}
      </div>

      {done.length > 0 && (
        <div className="loop-group">
          <button
            type="button"
            className="collapse-heading"
            onClick={() => setShowDone((v) => !v)}
          >
            <span>
              Completed <span className="count-badge">{done.length}</span>
            </span>
            <span className="collapse-heading__hint">{showDone ? 'Hide ▾' : 'Show ▸'}</span>
          </button>
          {showDone && <div className="loop-grid">{done.map(renderCard)}</div>}
        </div>
      )}
    </section>
  );
}
