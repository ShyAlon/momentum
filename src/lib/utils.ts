import { v4 as uuidv4 } from 'uuid';

export const nowIso = (): string => new Date().toISOString();

export const newId = (): string => uuidv4();

export const toLocalDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const weekStartFrom = (date: Date): string => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return toLocalDate(d);
};

export const weekEndFromStart = (weekStart: string): string => {
  const d = new Date(`${weekStart}T00:00:00`);
  d.setDate(d.getDate() + 6);
  return toLocalDate(d);
};

export const formatDateTimeForIcsUtc = (date: Date): string =>
  `${date.getUTCFullYear()}${`${date.getUTCMonth() + 1}`.padStart(2, '0')}${`${date.getUTCDate()}`.padStart(2, '0')}T${`${date.getUTCHours()}`.padStart(2, '0')}${`${date.getUTCMinutes()}`.padStart(2, '0')}${`${date.getUTCSeconds()}`.padStart(2, '0')}Z`;

export const clampLogSize = <T>(items: T[], max = 500): T[] => {
  if (items.length <= max) return items;
  return items.slice(items.length - max);
};

export const normalizeText = (value: string): string => value.trim();
