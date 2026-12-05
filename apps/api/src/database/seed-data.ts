import { Equipment, MuscleGroup } from '../modules/exercises/exercise.entity';

const {
  CHEST,
  BACK,
  SHOULDERS,
  BICEPS,
  TRICEPS,
  QUADS,
  HAMSTRINGS,
  GLUTES,
  CALVES,
  CORE,
  FULL_BODY,
} = MuscleGroup;
const { BARBELL, DUMBBELL, MACHINE, CABLE, BODYWEIGHT, KETTLEBELL } = Equipment;

/** Built-in exercise library shared by every account. */
export const BUILT_IN_EXERCISES: Array<[string, MuscleGroup, Equipment]> = [
  ['Bench Press', CHEST, BARBELL],
  ['Incline Dumbbell Press', CHEST, DUMBBELL],
  ['Dumbbell Fly', CHEST, DUMBBELL],
  ['Cable Crossover', CHEST, CABLE],
  ['Push-up', CHEST, BODYWEIGHT],
  ['Overhead Press', SHOULDERS, BARBELL],
  ['Dumbbell Lateral Raise', SHOULDERS, DUMBBELL],
  ['Face Pull', SHOULDERS, CABLE],
  ['Deadlift', BACK, BARBELL],
  ['Barbell Row', BACK, BARBELL],
  ['Pull-up', BACK, BODYWEIGHT],
  ['Lat Pulldown', BACK, CABLE],
  ['Seated Cable Row', BACK, CABLE],
  ['One-Arm Dumbbell Row', BACK, DUMBBELL],
  ['Barbell Curl', BICEPS, BARBELL],
  ['Hammer Curl', BICEPS, DUMBBELL],
  ['Triceps Pushdown', TRICEPS, CABLE],
  ['Overhead Triceps Extension', TRICEPS, DUMBBELL],
  ['Dips', TRICEPS, BODYWEIGHT],
  ['Back Squat', QUADS, BARBELL],
  ['Front Squat', QUADS, BARBELL],
  ['Leg Press', QUADS, MACHINE],
  ['Bulgarian Split Squat', QUADS, DUMBBELL],
  ['Romanian Deadlift', HAMSTRINGS, BARBELL],
  ['Lying Leg Curl', HAMSTRINGS, MACHINE],
  ['Hip Thrust', GLUTES, BARBELL],
  ['Standing Calf Raise', CALVES, MACHINE],
  ['Hanging Leg Raise', CORE, BODYWEIGHT],
  ['Cable Crunch', CORE, CABLE],
  ['Kettlebell Swing', FULL_BODY, KETTLEBELL],
];

export interface SeedSlot {
  exercise: string;
  sets: number;
  repMin: number;
  repMax: number;
  increment: number;
  start: number;
  rest: number;
}

const slot = (
  exercise: string,
  sets: number,
  repMin: number,
  repMax: number,
  increment: number,
  start: number,
  rest = 90,
): SeedSlot => ({ exercise, sets, repMin, repMax, increment, start, rest });

/** Alex's push / pull / legs split. */
export const DEMO_ROUTINES: Array<{ name: string; notes: string; slots: SeedSlot[] }> = [
  {
    name: 'Push',
    notes: 'Chest, shoulders and triceps. Pause the first bench rep.',
    slots: [
      slot('Bench Press', 3, 6, 10, 2.5, 60, 150),
      slot('Overhead Press', 3, 6, 10, 2.5, 35, 120),
      slot('Incline Dumbbell Press', 3, 8, 12, 2, 22, 90),
      slot('Triceps Pushdown', 3, 10, 15, 2.5, 25, 60),
    ],
  },
  {
    name: 'Pull',
    notes: 'Back and biceps. Straps allowed on the last row set.',
    slots: [
      slot('Barbell Row', 3, 6, 10, 2.5, 55, 120),
      slot('Lat Pulldown', 3, 8, 12, 2.5, 50, 90),
      slot('Face Pull', 3, 12, 15, 2.5, 20, 60),
      slot('Barbell Curl', 3, 8, 12, 2.5, 25, 60),
    ],
  },
  {
    name: 'Legs',
    notes: 'Squat first while fresh. Belt for top sets.',
    slots: [
      slot('Back Squat', 3, 5, 8, 2.5, 80, 180),
      slot('Romanian Deadlift', 3, 6, 10, 2.5, 70, 150),
      slot('Leg Press', 3, 10, 15, 5, 140, 90),
      slot('Standing Calf Raise', 3, 10, 15, 5, 60, 60),
    ],
  },
];

export const DEMO_PASSWORD = 'repladder-demo';

export const DEMO_USERS = {
  alex: {
    email: 'alex@repladder.dev',
    displayName: 'Alex Rivera',
    timezone: 'Asia/Kuala_Lumpur',
    weeklyGoal: 3,
  },
  sam: {
    email: 'sam@repladder.dev',
    displayName: 'Sam Lee',
    timezone: 'Europe/London',
    weeklyGoal: 2,
  },
};
