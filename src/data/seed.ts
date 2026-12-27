import { AppState } from '../types';
import { addDaysIso, daysUntilWeekend } from '../utils/dates';

function ymdFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function createSeedState(): AppState {
  const now = new Date();
  const nowIso = now.toISOString();
  const weekendDays = Math.max(daysUntilWeekend(now), 2);

  return {
    version: 1,
    groceryWindows: [
      {
        id: 'gw-weekend',
        label: 'Weekend Kitchen Run',
        days: weekendDays,
        startsAt: nowIso,
        endsAt: addDaysIso(now, weekendDays),
      },
      {
        id: 'gw-biweekly',
        label: '14-Day Pantry Restock',
        days: 14,
        startsAt: nowIso,
        endsAt: addDaysIso(now, 14),
      },
    ],
    groceryItems: [
      {
        id: 'gi-1',
        windowId: 'gw-weekend',
        name: 'Whole milk',
        quantity: '2 L',
        bought: false,
        createdAt: nowIso,
      },
      {
        id: 'gi-2',
        windowId: 'gw-weekend',
        name: 'Eggs',
        quantity: '1 dozen',
        bought: false,
        createdAt: nowIso,
      },
      {
        id: 'gi-3',
        windowId: 'gw-weekend',
        name: 'Fresh coriander & lemons',
        quantity: '1 bunch',
        bought: true,
        createdAt: nowIso,
      },
      {
        id: 'gi-4',
        windowId: 'gw-biweekly',
        name: 'Coffee beans',
        quantity: '500 g',
        bought: false,
        createdAt: nowIso,
      },
      {
        id: 'gi-5',
        windowId: 'gw-biweekly',
        name: 'Dish soap refill',
        quantity: '1 pack',
        bought: false,
        createdAt: nowIso,
      },
    ],
    openLoops: [
      {
        id: 'ol-book-1',
        view: 'life',
        category: 'book',
        title: 'Project Hail Mary',
        status: 'paused',
        pauseNote: 'Page 142 — Grace just decoded the first message; curious what they build next.',
        deadline: ymdFromNow(6),
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'ol-course-1',
        view: 'life',
        category: 'course',
        title: 'TypeScript Advanced Patterns',
        status: 'paused',
        pauseNote: 'Module 3, Lesson 2 — stopped right before discriminated unions + exhaustive checks.',
        deadline: ymdFromNow(10),
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'ol-side-1',
        view: 'life',
        category: 'side-project',
        title: 'Weekend Expense Splitter CLI',
        status: 'blocked',
        pauseNote: 'Parked until I finish this PWA prototype — not abandoned, revisit once v1 ships.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'ol-dev-1',
        view: 'dev',
        category: 'dev-task',
        title: 'Refactor auth token refresh retry',
        status: 'active',
        pauseNote: 'Reproduced race condition in tests; next step is serializing refresh promise.',
        deadline: ymdFromNow(2),
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'ol-dev-2',
        view: 'dev',
        category: 'dev-task',
        title: 'Migrate legacy analytics events',
        status: 'blocked',
        pauseNote: 'Waiting on updated event schema from product team before touching tracking calls.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
  };
}
