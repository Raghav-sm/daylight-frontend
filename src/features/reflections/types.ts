export type CurvePoint = { x: number; y: number };
export type MomentKind = 'flare' | 'shadow';
export type MomentMarker = { kind: MomentKind; x: number; note: string };

export type ReflectionDocument = {
  date: string;
  word: string;
  paragraph: string;
  person: string;
  curve: CurvePoint[];
  markers: MomentMarker[];
};

export type DailyReflection = ReflectionDocument & {
  id: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type ReflectionWrite = Omit<ReflectionDocument, 'date'> & { expectedRevision: number | null };

export type LegacyReflection = ReflectionDocument & { id?: string };
