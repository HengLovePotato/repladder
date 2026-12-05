import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type {
  Exercise,
  ExerciseProgress,
  MuscleGroup,
  NextSession,
  PersonalRecord,
  Routine,
  SaveRoutineInput,
  StatsSummary,
  User,
  WeeklyVolume,
  Workout,
  WorkoutList,
  WorkoutStatus,
} from './types';

export const keys = {
  me: ['me'] as const,
  summary: ['stats', 'summary'] as const,
  weekly: (weeks: number) => ['stats', 'weekly', weeks] as const,
  routines: ['routines'] as const,
  routine: (id: string) => ['routines', id] as const,
  nextSession: (id: string) => ['routines', id, 'next'] as const,
  workouts: (params: object) => ['workouts', 'list', params] as const,
  workout: (id: string) => ['workouts', 'detail', id] as const,
  activeWorkout: ['workouts', 'active'] as const,
  exercises: (params: object) => ['exercises', 'list', params] as const,
  progress: (id: string) => ['exercises', id, 'progress'] as const,
  records: ['records'] as const,
};

const qs = (params: Record<string, string | number | undefined>) => {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
  return entries.length
    ? `?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString()}`
    : '';
};

// ------------------------------------------------------------------ queries

export const useStatsSummary = () =>
  useQuery({ queryKey: keys.summary, queryFn: () => api<StatsSummary>('/stats/summary') });

export const useWeeklyVolume = (weeks = 8) =>
  useQuery({
    queryKey: keys.weekly(weeks),
    queryFn: () => api<WeeklyVolume[]>(`/stats/weekly-volume?weeks=${weeks}`),
  });

export const useRoutines = () =>
  useQuery({ queryKey: keys.routines, queryFn: () => api<Routine[]>('/routines') });

export const useRoutine = (id: string | undefined) =>
  useQuery({
    queryKey: keys.routine(id ?? ''),
    queryFn: () => api<Routine>(`/routines/${id}`),
    enabled: !!id,
  });

export const useNextSession = (id: string) =>
  useQuery({
    queryKey: keys.nextSession(id),
    queryFn: () => api<NextSession>(`/routines/${id}/next`),
  });

export const useWorkouts = (params: { status?: WorkoutStatus; limit?: number; offset?: number }) =>
  useQuery({
    queryKey: keys.workouts(params),
    queryFn: () => api<WorkoutList>(`/workouts${qs(params)}`),
  });

export const useWorkout = (id: string) =>
  useQuery({ queryKey: keys.workout(id), queryFn: () => api<Workout>(`/workouts/${id}`) });

export const useActiveWorkout = () =>
  useQuery({
    queryKey: keys.activeWorkout,
    queryFn: () => api<{ workout: Workout | null }>('/workouts/active'),
  });

export const useExercises = (params: { search?: string; muscleGroup?: MuscleGroup | '' } = {}) =>
  useQuery({
    queryKey: keys.exercises(params),
    queryFn: () => api<Exercise[]>(`/exercises${qs(params)}`),
    placeholderData: (prev) => prev,
  });

export const useExerciseProgress = (id: string) =>
  useQuery({
    queryKey: keys.progress(id),
    queryFn: () => api<ExerciseProgress>(`/exercises/${id}/progress`),
  });

export const useRecords = (limit = 8) =>
  useQuery({
    queryKey: [...keys.records, limit],
    queryFn: () => api<PersonalRecord[]>(`/records?limit=${limit}`),
  });

// ------------------------------------------------------------------ mutations

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Pick<User, 'displayName' | 'weeklyGoal' | 'timezone'>>) =>
      api<User>('/me', { method: 'PATCH', body }),
    onSuccess: (user) => {
      qc.setQueryData(keys.me, user);
      void qc.invalidateQueries({ queryKey: ['stats'] });
    },
  });
}

export function useSaveRoutine(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SaveRoutineInput) =>
      api<Routine>(id ? `/routines/${id}` : '/routines', { method: id ? 'PUT' : 'POST', body }),
    onSuccess: (routine) => {
      qc.setQueryData(keys.routine(routine.id), routine);
      void qc.invalidateQueries({ queryKey: keys.routines });
    },
  });
}

export function useDeleteRoutine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/routines/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.routines }),
  });
}

export function useCreateExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Pick<Exercise, 'name' | 'muscleGroup' | 'equipment'>) =>
      api<Exercise>('/exercises', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['exercises'] }),
  });
}

export function useDeleteExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/exercises/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['exercises'] }),
  });
}

export function useStartWorkout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { routineId?: string; name?: string }) =>
      api<Workout>('/workouts', { method: 'POST', body }),
    onSuccess: (workout) => {
      qc.setQueryData(keys.workout(workout.id), workout);
      qc.setQueryData(keys.activeWorkout, { workout });
    },
  });
}

/**
 * All in-workout edits return the full workout, so the cache is replaced with the
 * server's version instead of being patched by hand. Edits to one workout share a
 * mutation scope, which makes TanStack Query run them one after another: an older
 * response can never arrive last and overwrite a newer one when sets are ticked fast.
 */
export function useWorkoutMutation<TVars>(
  workoutId: string,
  request: (vars: TVars) => Promise<Workout>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: request,
    scope: { id: `workout-${workoutId}` },
    onSuccess: (workout) => {
      qc.setQueryData(keys.workout(workoutId), workout);
      if (workout.status === 'IN_PROGRESS') {
        qc.setQueryData(keys.activeWorkout, { workout });
      } else {
        qc.setQueryData(keys.activeWorkout, { workout: null });
        void qc.invalidateQueries({ queryKey: ['stats'] });
        void qc.invalidateQueries({ queryKey: ['workouts', 'list'] });
        void qc.invalidateQueries({ queryKey: keys.records });
        void qc.invalidateQueries({ queryKey: keys.routines });
        void qc.invalidateQueries({ queryKey: ['exercises'] });
      }
    },
  });
}

export function useDeleteWorkout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/workouts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['workouts'] });
      void qc.invalidateQueries({ queryKey: ['stats'] });
      void qc.invalidateQueries({ queryKey: keys.records });
    },
  });
}
