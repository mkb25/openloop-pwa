import { FormEvent, useState } from 'react';
import { GroceryWindow, OpenLoopCategory, OpenLoopStatus } from '../types';

type QuickKind = 'grocery' | 'dev' | 'life';

interface QuickAddFabProps {
  windows: GroceryWindow[];
  onAddGrocery: (windowId: string, name: string, quantity: string) => void;
  onAddLoop: (draft: {
    view: 'dev' | 'life';
    category: OpenLoopCategory;
    title: string;
    status: OpenLoopStatus;
    pauseNote: string;
    deadline?: string;
  }) => void;
}

export function QuickAddFab({ windows, onAddGrocery, onAddLoop }: QuickAddFabProps) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<QuickKind>('grocery');
  const [title, setTitle] = useState('');
  const [extra, setExtra] = useState('');
  const [lifeCategory, setLifeCategory] = useState<OpenLoopCategory>('book');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    if (kind === 'grocery') {
      const targetWindow = windows[0]?.id;
      if (!targetWindow) return;
      onAddGrocery(targetWindow, cleanTitle, extra.trim());
    } else if (kind === 'dev') {
      onAddLoop({
        view: 'dev',
        category: 'dev-task',
        title: cleanTitle,
        status: 'active',
        pauseNote: extra.trim(),
      });
    } else {
      onAddLoop({
        view: 'life',
        category: lifeCategory,
        title: cleanTitle,
        status: 'paused',
        pauseNote: extra.trim(),
      });
    }

    setTitle('');
    setExtra('');
    setOpen(false);
  }

  return (
    <div className="fab-wrap">
      {open && (
        <form className="fab-sheet" onSubmit={handleSubmit} aria-label="Quick add item">
          <div className="fab-sheet__head">
            <span>Quick add</span>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setOpen(false)}
              aria-label="Close quick add"
            >
              ×
            </button>
          </div>

          <div className="fab-kinds" role="group" aria-label="Item type">
            <button
              type="button"
              className={`fab-kind ${kind === 'grocery' ? 'fab-kind--active' : ''}`}
              onClick={() => setKind('grocery')}
            >
              Grocery
            </button>
            <button
              type="button"
              className={`fab-kind ${kind === 'dev' ? 'fab-kind--active' : ''}`}
              onClick={() => setKind('dev')}
            >
              Dev task
            </button>
            <button
              type="button"
              className={`fab-kind ${kind === 'life' ? 'fab-kind--active' : ''}`}
              onClick={() => setKind('life')}
            >
              Life
            </button>
          </div>

          {kind === 'life' && (
            <select
              value={lifeCategory}
              onChange={(e) => setLifeCategory(e.target.value as OpenLoopCategory)}
              aria-label="Life item category"
            >
              <option value="book">Book</option>
              <option value="course">Course</option>
              <option value="side-project">Side project</option>
            </select>
          )}

          <input
            type="text"
            required
            autoFocus
            placeholder={
              kind === 'grocery'
                ? 'Item name (e.g., Almond milk)'
                : kind === 'dev'
                ? 'Task title'
                : 'Book, course, or project title'
            }
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <input
            type="text"
            placeholder={
              kind === 'grocery'
                ? 'Qty (optional)'
                : 'One-line pause hook (optional)'
            }
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
          />

          <button type="submit" className="btn btn--primary fab-sheet__submit">
            Add to {kind === 'grocery' ? 'Groceries' : kind === 'dev' ? 'Dev list' : 'Life'}
          </button>
        </form>
      )}

      <button
        type="button"
        className={`fab-btn ${open ? 'fab-btn--open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close quick add' : 'Quick add task or grocery'}
        title="Quick add"
      >
        +
      </button>
    </div>
  );
}
