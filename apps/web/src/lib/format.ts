import type { Equipment, MuscleGroup, RecordType, SuggestionReason } from '../api/types';

/** 62.5 → "62.5", 60 → "60", 1.25 → "1.25". */
export function kg(value: number | null | undefined): string {
  if (value === null || value === undefined) return '–';
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
}

/** Large volumes read better as "12.4 t". */
export function volume(valueKg: number): string {
  if (valueKg >= 10_000) return `${(valueKg / 1000).toFixed(1)} t`;
  return `${Math.round(valueKg).toLocaleString('en-US')} kg`;
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function longDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** "3 days ago", "today", "in the future" fallback for clock skew. */
export function relativeDays(iso: string, now = new Date()): string {
  const days = Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
}

export function duration(startIso: string, endIso: string | null, now = new Date()): string {
  const end = endIso ? new Date(endIso) : now;
  const minutes = Math.max(0, Math.round((end.getTime() - new Date(startIso).getTime()) / 60_000));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

export function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const MUSCLE_LABEL: Record<MuscleGroup, string> = {
  CHEST: 'Chest',
  BACK: 'Back',
  SHOULDERS: 'Shoulders',
  BICEPS: 'Biceps',
  TRICEPS: 'Triceps',
  QUADS: 'Quads',
  HAMSTRINGS: 'Hamstrings',
  GLUTES: 'Glutes',
  CALVES: 'Calves',
  CORE: 'Core',
  FULL_BODY: 'Full body',
};

/** Muscle groups clustered into four readable chart colours. */
export const MUSCLE_COLOR: Record<MuscleGroup, string> = {
  CHEST: '#ea580c',
  SHOULDERS: '#fb923c',
  TRICEPS: '#fdba74',
  BACK: '#0f766e',
  BICEPS: '#5eead4',
  QUADS: '#1d4ed8',
  HAMSTRINGS: '#60a5fa',
  GLUTES: '#93c5fd',
  CALVES: '#bfdbfe',
  CORE: '#78716c',
  FULL_BODY: '#a8a29e',
};

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  BARBELL: 'Barbell',
  DUMBBELL: 'Dumbbell',
  MACHINE: 'Machine',
  CABLE: 'Cable',
  BODYWEIGHT: 'Bodyweight',
  KETTLEBELL: 'Kettlebell',
  OTHER: 'Other',
};

export const REASON_LABEL: Record<SuggestionReason, string> = {
  FIRST_SESSION: 'First session',
  INCREASE: 'Add weight',
  ADD_REPS: 'Add reps',
  HOLD: 'Repeat',
  DELOAD: 'Deload',
};

export const RECORD_LABEL: Record<RecordType, string> = {
  MAX_WEIGHT: 'Heaviest weight',
  EST_1RM: 'Est. 1RM',
  SESSION_VOLUME: 'Session volume',
};

export function recordValue(type: RecordType, value: number, reps: number | null): string {
  if (type === 'MAX_WEIGHT') return `${kg(value)} kg${reps ? ` × ${reps}` : ''}`;
  if (type === 'EST_1RM') return `${kg(value)} kg`;
  return volume(value);
}
