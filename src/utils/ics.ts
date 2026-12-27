import { OpenLoopItem } from '../types';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function toIcsDateValue(ymd: string): string {
  return ymd.replace(/-/g, '');
}

function nextDayValue(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const next = new Date(y, m - 1, d + 1);
  return `${next.getFullYear()}${String(next.getMonth() + 1).padStart(2, '0')}${String(
    next.getDate()
  ).padStart(2, '0')}`;
}

function utcStamp(): string {
  return new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Pure RFC-5545 all-day calendar event builder (INV-5).
 * Delegates reliable mobile/desktop notification delivery to the OS calendar in v1.
 */
export function buildIcsEvent(item: OpenLoopItem): string {
  if (!item.deadline) {
    throw new Error('Cannot export an Open-Loop Item without a deadline.');
  }

  const dtStart = toIcsDateValue(item.deadline);
  const dtEnd = nextDayValue(item.deadline);
  const descriptionParts = [
    `Status: ${item.status}`,
    `Category: ${item.category}`,
    item.pauseNote ? `Where I left off: ${item.pauseNote}` : '',
  ].filter(Boolean);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//OpenLoop PWA//v1//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${item.id}@openloop.local`,
    `DTSTAMP:${utcStamp()}`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `DTEND;VALUE=DATE:${dtEnd}`,
    `SUMMARY:${escapeIcsText(item.title)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT9H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Reminder: ${item.title}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadIcs(item: OpenLoopItem): void {
  const content = buildIcsEvent(item);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = item.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'deadline';

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slug}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
