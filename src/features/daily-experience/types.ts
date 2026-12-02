import type { LegacyReflection } from '@/features/reflections/types';

export type LegacyPlanActivity = {
  id: string;
  date: string;
  title: string;
  startMinute: number;
  endMinute: number;
  note: string;
  link: { projectId: string; taskId: string } | null;
  review: 'unreviewed' | 'done' | 'not-done';
};

export type LegacyDailyStore = {
  version: 1;
  plan: Record<string, LegacyPlanActivity[]>;
  reflections: Record<string, LegacyReflection>;
};

export type DailyExperienceImport = {
  version: 1;
  timeZone: string;
  activities: LegacyPlanActivity[];
  reflections: LegacyReflection[];
};

export type DailyExperienceImportReport = {
  activitiesImported: number;
  activitiesSkipped: number;
  reflectionsImported: number;
  reflectionsSkipped: number;
  linksRemoved: number;
};

export type LegacyStoreRead =
  | { kind: 'none' }
  | { kind: 'valid'; store: LegacyDailyStore }
  | { kind: 'invalid' };
