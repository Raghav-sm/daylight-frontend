import type { LegacyDailyStore, LegacyPlanActivity, LegacyStoreRead } from './types';
import type { LegacyReflection } from '@/features/reflections/types';

function storageKey(userId: string) {
  return `daylight:daily:v1:${userId}`;
}

function completionKey(userId: string) {
  return `daylight:daily:v1:imported:${userId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isLegacyActivity(value: unknown): value is LegacyPlanActivity {
  if (!isRecord(value)) return false;
  const link = value.link;
  return typeof value.id === 'string'
    && isDateKey(value.date)
    && typeof value.title === 'string' && value.title.trim().length > 0 && value.title.length <= 90
    && typeof value.startMinute === 'number' && Number.isInteger(value.startMinute) && value.startMinute >= 0 && value.startMinute <= 1438
    && typeof value.endMinute === 'number' && Number.isInteger(value.endMinute) && value.endMinute > value.startMinute && value.endMinute <= 1439
    && typeof value.note === 'string' && value.note.length <= 1000
    && (link === null || (isRecord(link) && typeof link.projectId === 'string' && typeof link.taskId === 'string'))
    && ['unreviewed', 'done', 'not-done'].includes(String(value.review));
}

function isLegacyReflection(value: unknown): value is LegacyReflection {
  if (!isRecord(value) || !Array.isArray(value.curve) || !Array.isArray(value.markers)) return false;
  const pointIsValid = (point: unknown) => isRecord(point)
    && typeof point.x === 'number' && Number.isFinite(point.x) && point.x >= 0 && point.x <= 1
    && typeof point.y === 'number' && Number.isFinite(point.y) && point.y >= 0 && point.y <= 1;
  const markerIsValid = (marker: unknown) => isRecord(marker)
    && (marker.kind === 'flare' || marker.kind === 'shadow')
    && typeof marker.x === 'number' && Number.isFinite(marker.x) && marker.x >= 0 && marker.x <= 1
    && typeof marker.note === 'string' && marker.note.length <= 280;
  const curve = value.curve;
  const markers = value.markers;
  const markerKinds = markers.filter(isRecord).map((marker) => marker.kind);
  return isDateKey(value.date)
    && typeof value.word === 'string' && value.word.length <= 48 && (!value.word.trim() || !/\s/.test(value.word.trim()))
    && typeof value.paragraph === 'string' && value.paragraph.length <= 4000
    && typeof value.person === 'string' && value.person.length <= 120
    && value.curve.length <= 512
    && value.markers.length <= 2
    && value.curve.every(pointIsValid)
    && value.markers.every(markerIsValid)
    && curve.every((point, index) => index === 0 || (point as { x: number }).x >= (curve[index - 1] as { x: number }).x)
    && new Set(markerKinds).size === markerKinds.length
    && (!markers.length || curve.length > 0)
    && (!curve.length || markers.every((marker) => {
      if (!isRecord(marker)) return false;
      return (marker.x as number) >= (curve[0] as { x: number }).x
        && (marker.x as number) <= (curve[curve.length - 1] as { x: number }).x;
    }));
}

export function readLegacyDailyStore(userId: string): LegacyStoreRead {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(storageKey(userId));
  } catch {
    return { kind: 'invalid' };
  }
  if (raw === null) return { kind: 'none' };

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.plan) || !isRecord(parsed.reflections)) {
      return { kind: 'invalid' };
    }
    const plan: LegacyDailyStore['plan'] = {};
    for (const [date, activities] of Object.entries(parsed.plan)) {
      if (!Array.isArray(activities) || activities.some((activity) => !isLegacyActivity(activity) || activity.date !== date)) {
        return { kind: 'invalid' };
      }
      plan[date] = activities;
    }
    const reflections: LegacyDailyStore['reflections'] = {};
    for (const [date, reflection] of Object.entries(parsed.reflections)) {
      if (!isLegacyReflection(reflection) || reflection.date !== date) return { kind: 'invalid' };
      reflections[date] = reflection;
    }
    return { kind: 'valid', store: { version: 1, plan, reflections } };
  } catch {
    return { kind: 'invalid' };
  }
}

export function hasLegacyImportCompleted(userId: string): boolean {
  try {
    return window.localStorage.getItem(completionKey(userId)) === 'complete';
  } catch {
    return false;
  }
}

export function markLegacyImportCompleted(userId: string): void {
  window.localStorage.setItem(completionKey(userId), 'complete');
}
