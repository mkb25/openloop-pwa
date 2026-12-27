import { OpenLoopItem } from '../types';

const CALENDAR_API = 'https://www.googleapis.com/calendar/v3';
const OPENLOOP_CALENDAR_NAME = 'OpenLoop';

interface CalendarListResponse {
  items?: { id: string; summary?: string }[];
}

interface CalendarEventsResponse {
  items?: {
    id: string;
    extendedProperties?: { private?: { openloopId?: string } };
  }[];
}

function nextDay(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const next = new Date(y, m - 1, d + 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(
    next.getDate()
  ).padStart(2, '0')}`;
}

export async function ensureOpenLoopCalendar(accessToken: string): Promise<string> {
  const listRes = await fetch(`${CALENDAR_API}/users/me/calendarList`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!listRes.ok) {
    throw new Error(`Google Calendar list failed (${listRes.status}).`);
  }
  const list = (await listRes.json()) as CalendarListResponse;
  const existing = list.items?.find((cal) => cal.summary === OPENLOOP_CALENDAR_NAME);
  if (existing) return existing.id;

  const createRes = await fetch(`${CALENDAR_API}/calendars`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary: OPENLOOP_CALENDAR_NAME,
      description: 'Deadlines & pause-hook reminders synced from OpenLoop PWA.',
    }),
  });
  if (!createRes.ok) {
    throw new Error(`Could not create OpenLoop calendar (${createRes.status}).`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

/**
 * Syncs Open-Loop deadlines into a dedicated "OpenLoop" Google Calendar.
 * Items marked "blocked" (parked intentionally) or "done" are removed so they never nag.
 */
export async function syncDeadlinesToCalendar(
  accessToken: string,
  openLoops: OpenLoopItem[]
): Promise<{ synced: number; removed: number }> {
  const calendarId = await ensureOpenLoopCalendar(accessToken);

  const eventsRes = await fetch(
    `${CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events?maxResults=250`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!eventsRes.ok) {
    throw new Error(`Google Calendar events read failed (${eventsRes.status}).`);
  }
  const existingData = (await eventsRes.json()) as CalendarEventsResponse;
  const eventByLoopId = new Map<string, string>();
  for (const ev of existingData.items ?? []) {
    const loopId = ev.extendedProperties?.private?.openloopId;
    if (loopId) eventByLoopId.set(loopId, ev.id);
  }

  let synced = 0;
  let removed = 0;

  for (const item of openLoops) {
    const shouldHaveEvent =
      Boolean(item.deadline) && (item.status === 'active' || item.status === 'paused');
    const existingEventId = eventByLoopId.get(item.id);

    if (!shouldHaveEvent) {
      if (existingEventId) {
        await fetch(
          `${CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(
            existingEventId
          )}`,
          {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        removed += 1;
      }
      continue;
    }

    const description = [
      `Status: ${item.status}`,
      `Category: ${item.category}`,
      item.pauseNote ? `Where I left off: ${item.pauseNote}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const payload = {
      summary: item.title,
      description,
      start: { date: item.deadline! },
      end: { date: nextDay(item.deadline!) },
      extendedProperties: {
        private: { openloopId: item.id },
      },
      reminders: {
        useDefault: false,
        overrides: [{ method: 'popup', minutes: 9 * 60 }],
      },
    };

    const url = existingEventId
      ? `${CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(
          existingEventId
        )}`
      : `${CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events`;

    const res = await fetch(url, {
      method: existingEventId ? 'PATCH' : 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Calendar sync failed for "${item.title}" (${res.status}).`);
    }
    synced += 1;
  }

  return { synced, removed };
}
