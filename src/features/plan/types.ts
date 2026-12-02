export type PlanReview = 'unreviewed' | 'done' | 'not-done';

export type PlanLink = {
  projectId: string;
  taskId: string;
  goalName?: string;
  stepTitle?: string;
};

export type PlanActivity = {
  id: string;
  date: string;
  title: string;
  startMinute: number;
  endMinute: number;
  timeZone: string;
  note: string;
  link: PlanLink | null;
  review: PlanReview;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type PlanActivityCreate = {
  date: string;
  title: string;
  startMinute: number;
  endMinute: number;
  timeZone: string;
  note: string;
  link: Pick<PlanLink, 'projectId' | 'taskId'> | null;
};

export type PlanActivityUpdate = {
  expectedRevision: number;
  title?: string;
  startMinute?: number;
  endMinute?: number;
  note?: string;
  link?: Pick<PlanLink, 'projectId' | 'taskId'> | null;
};

export type PlanDaySummary = {
  date: string;
  total: number;
  done: number;
  eligible: number;
  percentage: number | null;
  isFinal: boolean;
};

export type PlanSummary = {
  days: PlanDaySummary[];
  week: { done: number; eligible: number; percentage: number | null };
};
