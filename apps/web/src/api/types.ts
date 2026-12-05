/** Types mirroring the API's response DTOs (see docs/openapi.yaml). */

export type MuscleGroup =
  | 'CHEST'
  | 'BACK'
  | 'SHOULDERS'
  | 'BICEPS'
  | 'TRICEPS'
  | 'QUADS'
  | 'HAMSTRINGS'
  | 'GLUTES'
  | 'CALVES'
  | 'CORE'
  | 'FULL_BODY';

export type Equipment =
  'BARBELL' | 'DUMBBELL' | 'MACHINE' | 'CABLE' | 'BODYWEIGHT' | 'KETTLEBELL' | 'OTHER';

export type WorkoutStatus = 'IN_PROGRESS' | 'COMPLETED' | 'DISCARDED';
export type SuggestionReason = 'FIRST_SESSION' | 'INCREASE' | 'ADD_REPS' | 'HOLD' | 'DELOAD';
export type RecordType = 'MAX_WEIGHT' | 'EST_1RM' | 'SESSION_VOLUME';

export interface User {
  id: string;
  email: string;
  displayName: string;
  weeklyGoal: number;
  timezone: string;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  custom: boolean;
}

export interface RoutineExercise {
  id: string;
  position: number;
  exercise: Exercise;
  targetSets: number;
  repMin: number;
  repMax: number;
  incrementKg: number;
  startWeightKg: number;
  restSeconds: number;
}

export interface Routine {
  id: string;
  name: string;
  notes: string | null;
  exercises: RoutineExercise[];
  lastPerformedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RoutineExerciseInput {
  exerciseId: string;
  targetSets: number;
  repMin: number;
  repMax: number;
  incrementKg: number;
  startWeightKg: number;
  restSeconds?: number;
}

export interface SaveRoutineInput {
  name: string;
  notes?: string;
  exercises: RoutineExerciseInput[];
}

export interface Suggestion {
  weightKg: number;
  reps: number;
  reason: SuggestionReason;
  note: string;
}

export interface NextSession {
  routineId: string;
  routineName: string;
  exercises: Array<{
    routineExerciseId: string;
    exercise: Exercise;
    targetSets: number;
    repMin: number;
    repMax: number;
    restSeconds: number;
    suggestion: Suggestion;
  }>;
}

export interface WorkoutSet {
  id: string;
  setNumber: number;
  targetReps: number | null;
  targetWeightKg: number | null;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  completed: boolean;
  completedAt: string | null;
}

export interface WorkoutExercise {
  id: string;
  position: number;
  exercise: Exercise;
  repMin: number | null;
  repMax: number | null;
  restSeconds: number;
  suggestionReason: SuggestionReason | null;
  suggestionNote: string | null;
  sets: WorkoutSet[];
}

export interface PersonalRecord {
  id: string;
  type: RecordType;
  value: number;
  previousValue: number;
  weightKg: number | null;
  reps: number | null;
  achievedAt: string;
  workoutId: string;
  exercise: { id: string; name: string };
}

export interface Workout {
  id: string;
  name: string;
  status: WorkoutStatus;
  routineId: string | null;
  startedAt: string;
  finishedAt: string | null;
  notes: string | null;
  exercises: WorkoutExercise[];
  totals: { completedSets: number; volumeKg: number };
  records: PersonalRecord[];
}

export interface WorkoutSummary {
  id: string;
  name: string;
  status: WorkoutStatus;
  routineId: string | null;
  startedAt: string;
  finishedAt: string | null;
  exerciseCount: number;
  completedSets: number;
  volumeKg: number;
  recordCount: number;
}

export interface WorkoutList {
  items: WorkoutSummary[];
  total: number;
}

export interface StatsSummary {
  weeklyGoal: number;
  thisWeek: number;
  streakWeeks: number;
  currentWeekMet: boolean;
  totalWorkouts: number;
  volumeLast7DaysKg: number;
  lastWorkoutAt: string | null;
}

export interface WeeklyVolume {
  weekStart: string;
  workouts: number;
  volumeKg: number;
  byMuscle: Partial<Record<MuscleGroup, number>>;
}

export interface ProgressSession {
  workoutId: string;
  date: string;
  topWeightKg: number;
  topReps: number;
  bestE1rmKg: number;
  volumeKg: number;
  sets: number;
}

export interface ExerciseProgress {
  exercise: Exercise;
  bests: {
    maxWeightKg: number | null;
    bestE1rmKg: number | null;
    bestSessionVolumeKg: number | null;
  };
  sessions: ProgressSession[];
}
