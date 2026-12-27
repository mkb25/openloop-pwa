import { FormEvent, useState } from 'react';
import { GroceryItem, GroceryWindow } from '../types';
import { daysUntilWeekend, formatShortDate, formatWindowRemaining } from '../utils/dates';

interface GroceryViewProps {
  windows: GroceryWindow[];
  items: GroceryItem[];
  onAddWindow: (label: string, days: number) => void;
  onDeleteWindow: (windowId: string) => void;
  onAddItem: (windowId: string, name: string, quantity: string) => void;
  onToggleItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
}

export function GroceryView({
  windows,
  items,
  onAddWindow,
  onDeleteWindow,
  onAddItem,
  onToggleItem,
  onDeleteItem,
}: GroceryViewProps) {
  const [selectedWindowId, setSelectedWindowId] = useState<string>(windows[0]?.id ?? '');
  const [showNewWindow, setShowNewWindow] = useState(false);
  const [windowLabel, setWindowLabel] = useState('');
  const [windowDays, setWindowDays] = useState<number>(7);

  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('');

  const activeWindow =
    windows.find((w) => w.id === selectedWindowId) ?? windows[0] ?? null;

  const windowItems = activeWindow
    ? items.filter((item) => item.windowId === activeWindow.id)
    : [];
  const pendingCount = windowItems.filter((item) => !item.bought).length;
  const boughtCount = windowItems.length - pendingCount;
  const progress =
    windowItems.length > 0 ? Math.round((boughtCount / windowItems.length) * 100) : 0;

  function handleCreateWindow(e: FormEvent) {
    e.preventDefault();
    const cleanDays = Math.max(1, Math.min(90, Number(windowDays) || 7));
    const defaultLabel =
      cleanDays <= 3
        ? 'Weekend Run'
        : cleanDays === 7
        ? 'Weekly Grocery Run'
        : cleanDays === 14
        ? '14-Day Pantry Restock'
        : `${cleanDays}-Day List`;
    onAddWindow(windowLabel.trim() || defaultLabel, cleanDays);
    setWindowLabel('');
    setShowNewWindow(false);
  }

  function handleAddItem(e: FormEvent) {
    e.preventDefault();
    if (!activeWindow || !itemName.trim()) return;
    onAddItem(activeWindow.id, itemName.trim(), itemQty.trim());
    setItemName('');
    setItemQty('');
  }

  return (
    <section className="view-section">
      <div className="view-header">
        <div>
          <h1>Groceries</h1>
          <p className="view-subtitle">
            Time-windowed household checklists — pick a cycle, buy it, mark it done. No pause notes needed.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => setShowNewWindow((v) => !v)}
        >
          {showNewWindow ? 'Close' : '+ New time window'}
        </button>
      </div>

      {showNewWindow && (
        <form className="panel panel--accent inline-stack" onSubmit={handleCreateWindow}>
          <div className="form-row">
            <label className="field">
              <span>List name</span>
              <input
                type="text"
                placeholder="e.g., Weekly Market Run"
                value={windowLabel}
                onChange={(e) => setWindowLabel(e.target.value)}
              />
            </label>
            <label className="field field--narrow">
              <span>Days</span>
              <input
                type="number"
                min={1}
                max={90}
                value={windowDays}
                onChange={(e) => setWindowDays(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="preset-row">
            <button
              type="button"
              className="chip"
              onClick={() => {
                setWindowDays(Math.max(daysUntilWeekend(), 2));
                setWindowLabel('This Weekend');
              }}
            >
              Weekend
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => {
                setWindowDays(7);
                setWindowLabel('1-Week Grocery List');
              }}
            >
              1 week (7d)
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => {
                setWindowDays(14);
                setWindowLabel('14-Day Restock');
              }}
            >
              14 days
            </button>
            <button type="submit" className="btn btn--primary preset-row__submit">
              Create window
            </button>
          </div>
        </form>
      )}

      <div className="window-tabs" role="tablist" aria-label="Grocery time windows">
        {windows.map((win) => {
          const remaining = formatWindowRemaining(win.endsAt);
          const countPending = items.filter(
            (i) => i.windowId === win.id && !i.bought
          ).length;
          const isSelected = activeWindow?.id === win.id;

          return (
            <button
              key={win.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`window-tab ${isSelected ? 'window-tab--active' : ''}`}
              onClick={() => setSelectedWindowId(win.id)}
            >
              <span className="window-tab__name">{win.label}</span>
              <span className="window-tab__meta">
                <span className={remaining.urgent ? 'text-warn' : ''}>{remaining.label}</span>
                <span>·</span>
                <span>{countPending} left</span>
              </span>
            </button>
          );
        })}
      </div>

      {activeWindow ? (
        <div className="panel">
          <div className="window-summary">
            <div>
              <h2>{activeWindow.label}</h2>
              <p className="muted">
                {formatShortDate(activeWindow.startsAt)} → {formatShortDate(activeWindow.endsAt)}{' '}
                ({activeWindow.days}-day window) · {boughtCount} of {windowItems.length} bought
              </p>
            </div>
            <div className="window-summary__right">
              <span
                className={`pill ${
                  formatWindowRemaining(activeWindow.endsAt).urgent
                    ? 'pill--warn'
                    : 'pill--soft'
                }`}
              >
                {formatWindowRemaining(activeWindow.endsAt).label}
              </span>
              {windows.length > 1 && (
                <button
                  type="button"
                  className="btn btn--xs btn--ghost"
                  onClick={() => {
                    onDeleteWindow(activeWindow.id);
                    const next = windows.find((w) => w.id !== activeWindow.id);
                    setSelectedWindowId(next?.id ?? '');
                  }}
                >
                  Remove list
                </button>
              )}
            </div>
          </div>

          <div className="progress-track" aria-hidden="true">
            <div className="progress-track__fill" style={{ width: `${progress}%` }} />
          </div>

          <form className="quick-add" onSubmit={handleAddItem}>
            <input
              type="text"
              placeholder="Add grocery item (e.g., Rolled oats, olive oil)..."
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
            />
            <input
              type="text"
              className="quick-add__qty"
              placeholder="Qty (opt.)"
              value={itemQty}
              onChange={(e) => setItemQty(e.target.value)}
            />
            <button type="submit" className="btn btn--primary">
              Add
            </button>
          </form>

          {windowItems.length === 0 ? (
            <p className="empty-state">Nothing on this cycle yet — add items above.</p>
          ) : (
            <ul className="checklist">
              {windowItems
                .slice()
                .sort((a, b) => Number(a.bought) - Number(b.bought))
                .map((item) => (
                  <li
                    key={item.id}
                    className={`checklist__row ${item.bought ? 'checklist__row--done' : ''}`}
                  >
                    <label className="checklist__label">
                      <input
                        type="checkbox"
                        checked={item.bought}
                        onChange={() => onToggleItem(item.id)}
                      />
                      <span className="checklist__text">{item.name}</span>
                      {item.quantity && <span className="checklist__qty">{item.quantity}</span>}
                    </label>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`Delete ${item.name}`}
                    >
                      ×
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="panel empty-state">
          Create your first time-windowed grocery list above.
        </div>
      )}
    </section>
  );
}
