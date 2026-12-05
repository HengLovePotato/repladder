/**
 * Seeds the built-in exercise library and two demo accounts.
 *
 * Alex's eight weeks of history are produced by driving the real services
 * (start → log sets → complete), so suggestions, PRs and streaks in the demo
 * come from the same business rules the app uses. Re-running is safe: demo
 * users are deleted and recreated, built-in exercises are upserted by name.
 */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DataSource, IsNull } from 'typeorm';
import { AppModule } from '../app.module';
import { loadDotEnv } from '../config/configuration';
import { AuthService } from '../modules/auth/auth.service';
import { Equipment, Exercise, MuscleGroup } from '../modules/exercises/exercise.entity';
import { RoutinesService } from '../modules/routines/routines.service';
import { User } from '../modules/users/user.entity';
import { UsersService } from '../modules/users/users.service';
import { WorkoutsService } from '../modules/workouts/workouts.service';
import { BUILT_IN_EXERCISES, DEMO_PASSWORD, DEMO_ROUTINES, DEMO_USERS } from './seed-data';

const DAY = 86_400_000;
const WEEKS_OF_HISTORY = 8;
/** Training days relative to the Monday of each week: Mon / Wed / Fri. */
const TRAINING_DAYS = [0, 2, 4];
/** A few sessions are skipped so the history is not suspiciously perfect. */
const SKIPPED = new Set(['5:2', '2:1']);

/** Small deterministic PRNG so every seed run produces the same demo data. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function seed(): Promise<void> {
  loadDotEnv();
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  const ds = app.get(DataSource);
  const auth = app.get(AuthService, { strict: false });
  const users = app.get(UsersService, { strict: false });
  const routines = app.get(RoutinesService, { strict: false });
  const workouts = app.get(WorkoutsService, { strict: false });
  const rand = mulberry32(20261206);

  // 1. Built-in exercises.
  const exerciseRepo = ds.getRepository(Exercise);
  for (const [name, muscleGroup, equipment] of BUILT_IN_EXERCISES) {
    const existing = await exerciseRepo.findOneBy({ name, ownerId: IsNull() });
    if (!existing) await exerciseRepo.save(exerciseRepo.create({ name, muscleGroup, equipment }));
  }
  const byName = new Map(
    (await exerciseRepo.findBy({ ownerId: IsNull() })).map((e) => [e.name, e.id]),
  );
  console.info(`Exercise library: ${byName.size} built-in exercises`);

  // 2. Demo accounts (recreated from scratch).
  await ds.getRepository(User).delete(Object.values(DEMO_USERS).map((u) => ({ email: u.email })));

  const accounts: Record<string, string> = {};
  for (const [key, u] of Object.entries(DEMO_USERS)) {
    const { user } = await auth.register({
      email: u.email,
      password: DEMO_PASSWORD,
      displayName: u.displayName,
    });
    await users.update(user.id, { weeklyGoal: u.weeklyGoal, timezone: u.timezone });
    accounts[key] = user.id;
  }

  // 3. Alex's routines plus a custom exercise.
  const alex = accounts.alex;
  const custom = await exerciseRepo.save(
    exerciseRepo.create({
      name: 'Landmine Press',
      muscleGroup: MuscleGroup.SHOULDERS,
      equipment: Equipment.BARBELL,
      ownerId: alex,
    }),
  );
  const routineIds: string[] = [];
  for (const r of DEMO_ROUTINES) {
    const created = await routines.create(alex, {
      name: r.name,
      notes: r.notes,
      exercises: r.slots.map((s) => ({
        exerciseId: byName.get(s.exercise)!,
        targetSets: s.sets,
        repMin: s.repMin,
        repMax: s.repMax,
        incrementKg: s.increment,
        startWeightKg: s.start,
        restSeconds: s.rest,
      })),
    });
    routineIds.push(created.id);
  }

  // 4. Simulate the previous eight weeks plus the current week up to now, oldest first,
  //    so the demo dashboard always looks current whenever the seed is run.
  const now = Date.now();
  const thisMonday = new Date(now);
  thisMonday.setUTCHours(0, 0, 0, 0);
  thisMonday.setUTCDate(thisMonday.getUTCDate() - ((thisMonday.getUTCDay() + 6) % 7));

  let completed = 0;
  for (let week = WEEKS_OF_HISTORY; week >= 0; week -= 1) {
    for (let d = 0; d < TRAINING_DAYS.length; d += 1) {
      if (SKIPPED.has(`${week}:${d}`)) continue;
      const start = new Date(
        thisMonday.getTime() - week * 7 * DAY + TRAINING_DAYS[d] * DAY + (10 + d) * 3_600_000,
      );
      if (start.getTime() + 2 * 3_600_000 > now) continue; // not in the future
      const workout = await workouts.start(alex, { routineId: routineIds[d] });

      for (const we of workout.exercises) {
        for (const [i, set] of we.sets.entries()) {
          const target = set.targetReps ?? we.repMin ?? 8;
          let reps = target + [0, 1, 1, 2, 2, 3][Math.floor(rand() * 6)];
          if (i === we.sets.length - 1 && rand() < 0.2) reps -= 1;
          // Overhead press stalls at 40 kg, which exercises the hold/deload rules.
          if (we.exercise.name === 'Overhead Press' && (set.weightKg ?? 0) >= 40 && i > 0) {
            reps = (we.repMin ?? 6) - 1;
          }
          reps = Math.max(1, Math.min(reps, we.repMax ?? reps));
          await workouts.updateSet(alex, workout.id, set.id, {
            reps,
            rpe: i === we.sets.length - 1 ? 7 + Math.round(rand() * 4) / 2 : null,
            completed: true,
          });
        }
      }

      await workouts.complete(alex, workout.id);
      const finish = new Date(start.getTime() + (55 + Math.floor(rand() * 20)) * 60_000);
      await ds.query(`UPDATE workouts SET started_at = $2, finished_at = $3 WHERE id = $1`, [
        workout.id,
        start,
        finish,
      ]);
      await ds.query(
        `UPDATE workout_sets s SET completed_at = $2
           FROM workout_exercises we WHERE we.id = s.workout_exercise_id AND we.workout_id = $1`,
        [workout.id, finish],
      );
      await ds.query(`UPDATE personal_records SET achieved_at = $2 WHERE workout_id = $1`, [
        workout.id,
        finish,
      ]);
      completed += 1;
    }
  }
  await workouts.update(alex, (await workouts.list(alex, { limit: 1 })).items[0].id, {
    notes: 'Squats felt fast today. Try a belt on the top set next time.',
  });
  console.info(`Alex: ${routineIds.length} routines, ${completed} completed workouts`);

  // 5. Sam: a fresh account with a single beginner routine and no history.
  await routines.create(accounts.sam, {
    name: 'Full Body A',
    notes: 'Beginner full-body day, three times a week.',
    exercises: [
      ['Back Squat', 3, 5, 8, 2.5, 40],
      ['Bench Press', 3, 5, 8, 2.5, 30],
      ['Lat Pulldown', 3, 8, 12, 2.5, 35],
    ].map(([name, sets, repMin, repMax, inc, start]) => ({
      exerciseId: byName.get(name as string)!,
      targetSets: sets as number,
      repMin: repMin as number,
      repMax: repMax as number,
      incrementKg: inc as number,
      startWeightKg: start as number,
    })),
  });

  console.info(`Custom exercise for Alex: ${custom.name}`);
  console.info(
    `Demo logins (password "${DEMO_PASSWORD}"): ${Object.values(DEMO_USERS)
      .map((u) => u.email)
      .join(', ')}`,
  );
  await app.close();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
