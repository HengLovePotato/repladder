import { auth, createTestApp, registerUser, TestContext, TestUser } from './helpers';

interface SetBody {
  id: string;
  weightKg: number | null;
  reps: number | null;
  completed: boolean;
  targetReps: number | null;
}
interface ExerciseBody {
  id: string;
  exercise: { name: string };
  sets: SetBody[];
  suggestionReason: string | null;
}

describe('Workouts, progression and records (e2e)', () => {
  let ctx: TestContext;
  let lifter: TestUser;
  let other: TestUser;
  let routineId: string;

  const start = (user: TestUser, body: Record<string, unknown>) =>
    ctx.http().post('/api/workouts').set(auth(user)).send(body);

  const patchSet = (
    user: TestUser,
    workoutId: string,
    setId: string,
    body: Record<string, unknown>,
  ) => ctx.http().patch(`/api/workouts/${workoutId}/sets/${setId}`).set(auth(user)).send(body);

  /** Ticks every set off with the given reps (weight stays as pre-filled). */
  async function tickAll(workoutId: string, exercises: ExerciseBody[], reps: number) {
    for (const e of exercises) {
      for (const s of e.sets) {
        await patchSet(lifter, workoutId, s.id, { reps, completed: true }).expect(200);
      }
    }
  }

  beforeAll(async () => {
    ctx = await createTestApp();
    lifter = await registerUser(ctx, 'Lifter');
    other = await registerUser(ctx, 'Other');
    const routine = await ctx
      .http()
      .post('/api/routines')
      .set(auth(lifter))
      .send({
        name: 'Push',
        exercises: [
          {
            exerciseId: ctx.exercises['Bench Press'],
            targetSets: 3,
            repMin: 6,
            repMax: 8,
            incrementKg: 2.5,
            startWeightKg: 60,
            restSeconds: 150,
          },
        ],
      })
      .expect(201);
    routineId = routine.body.id;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  let firstId: string;

  it('starts a workout from a routine with pre-filled target sets', async () => {
    const res = await start(lifter, { routineId }).expect(201);
    firstId = res.body.id;
    expect(res.body).toMatchObject({ name: 'Push', status: 'IN_PROGRESS', routineId });
    const bench: ExerciseBody = res.body.exercises[0];
    expect(bench.suggestionReason).toBe('FIRST_SESSION');
    expect(bench.sets).toHaveLength(3);
    expect(bench.sets[0]).toMatchObject({ weightKg: 60, reps: 6, targetReps: 6, completed: false });
  });

  it('allows only one workout in progress', async () => {
    const res = await start(lifter, { name: 'Another' }).expect(409);
    expect(res.body.message).toMatch(/current workout/);
    const active = await ctx.http().get('/api/workouts/active').set(auth(lifter)).expect(200);
    expect(active.body.workout.id).toBe(firstId);
  });

  it('refuses to finish before any set is completed', async () => {
    await ctx.http().post(`/api/workouts/${firstId}/complete`).set(auth(lifter)).expect(422);
  });

  it('requires weight and reps on a completed set', async () => {
    const w = await ctx.http().get(`/api/workouts/${firstId}`).set(auth(lifter)).expect(200);
    const setId = w.body.exercises[0].sets[0].id;
    const res = await patchSet(lifter, firstId, setId, { reps: null, completed: true }).expect(400);
    expect(res.body.message).toMatch(/weight and reps/);
  });

  it('keeps other users out of the workout', async () => {
    await ctx.http().get(`/api/workouts/${firstId}`).set(auth(other)).expect(404);
    await ctx.http().post(`/api/workouts/${firstId}/complete`).set(auth(other)).expect(404);
  });

  it('completes the workout, dropping unticked sets, with no PRs on the first session', async () => {
    const w = await ctx.http().get(`/api/workouts/${firstId}`).set(auth(lifter)).expect(200);
    const [s1, s2] = w.body.exercises[0].sets as SetBody[];
    await patchSet(lifter, firstId, s1.id, { reps: 8, rpe: 8, completed: true }).expect(200);
    await patchSet(lifter, firstId, s2.id, { reps: 8, completed: true }).expect(200);

    const done = await ctx
      .http()
      .post(`/api/workouts/${firstId}/complete`)
      .set(auth(lifter))
      .expect(200);
    expect(done.body.status).toBe('COMPLETED');
    expect(done.body.finishedAt).not.toBeNull();
    expect(done.body.exercises[0].sets).toHaveLength(2);
    expect(done.body.totals).toEqual({ completedSets: 2, volumeKg: 960 });
    expect(done.body.records).toEqual([]);
  });

  it('locks a completed workout', async () => {
    const w = await ctx.http().get(`/api/workouts/${firstId}`).set(auth(lifter)).expect(200);
    const setId = w.body.exercises[0].sets[0].id;
    await patchSet(lifter, firstId, setId, { reps: 9 }).expect(409);
    await ctx.http().post(`/api/workouts/${firstId}/discard`).set(auth(lifter)).expect(409);
    await ctx.http().post(`/api/workouts/${firstId}/complete`).set(auth(lifter)).expect(409);
  });

  it('holds the weight when the session had too few sets', async () => {
    const next = await ctx
      .http()
      .get(`/api/routines/${routineId}/next`)
      .set(auth(lifter))
      .expect(200);
    expect(next.body.exercises[0].suggestion).toMatchObject({ reason: 'HOLD', weightKg: 60 });
  });

  let secondId: string;

  it('adds weight after all sets hit the top of the range, and records PRs', async () => {
    // Session 2: all three sets at 60 × 8 → next session should add 2.5 kg.
    const s2 = await start(lifter, { routineId }).expect(201);
    await tickAll(s2.body.id, s2.body.exercises, 8);
    const done2 = await ctx
      .http()
      .post(`/api/workouts/${s2.body.id}/complete`)
      .set(auth(lifter))
      .expect(200);
    // Same top weight and e1RM, but more total volume than session 1.
    expect(done2.body.records.map((r: { type: string }) => r.type)).toEqual(['SESSION_VOLUME']);

    const next = await ctx
      .http()
      .get(`/api/routines/${routineId}/next`)
      .set(auth(lifter))
      .expect(200);
    expect(next.body.exercises[0].suggestion).toMatchObject({
      reason: 'INCREASE',
      weightKg: 62.5,
      reps: 6,
    });

    // Session 3 is pre-filled at 62.5 kg × 6.
    const s3 = await start(lifter, { routineId }).expect(201);
    secondId = s3.body.id;
    expect(s3.body.exercises[0].sets[0]).toMatchObject({ weightKg: 62.5, reps: 6 });
    await tickAll(secondId, s3.body.exercises, 6);
    const done3 = await ctx
      .http()
      .post(`/api/workouts/${secondId}/complete`)
      .set(auth(lifter))
      .expect(200);
    const types = done3.body.records.map((r: { type: string }) => r.type);
    expect(types).toEqual(expect.arrayContaining(['MAX_WEIGHT']));
    const maxWeight = done3.body.records.find((r: { type: string }) => r.type === 'MAX_WEIGHT');
    expect(maxWeight).toMatchObject({ value: 62.5, previousValue: 60, reps: 6 });
    expect(maxWeight.exercise.name).toBe('Bench Press');
  });

  it('lists recent records and exercise progress', async () => {
    const records = await ctx.http().get('/api/records?limit=5').set(auth(lifter)).expect(200);
    expect(records.body.length).toBeGreaterThan(0);
    expect(records.body[0].workoutId).toBe(secondId);

    const progress = await ctx
      .http()
      .get(`/api/exercises/${ctx.exercises['Bench Press']}/progress`)
      .set(auth(lifter))
      .expect(200);
    expect(progress.body.sessions).toHaveLength(3);
    expect(progress.body.bests.maxWeightKg).toBe(62.5);
    // 60 × (1 + 8/30) = 76
    expect(progress.body.bests.bestE1rmKg).toBe(76);
    expect(progress.body.sessions[0]).toMatchObject({ topWeightKg: 60, topReps: 8, sets: 2 });
  });

  it('runs a freestyle workout with added exercises and sets, then discards it', async () => {
    const res = await start(lifter, { name: 'Garage session' }).expect(201);
    const id = res.body.id;
    expect(res.body.exercises).toEqual([]);

    const withEx = await ctx
      .http()
      .post(`/api/workouts/${id}/exercises`)
      .set(auth(lifter))
      .send({ exerciseId: ctx.exercises['Bench Press'], sets: 2 })
      .expect(201);
    const we: ExerciseBody = withEx.body.exercises[0];
    // Pre-filled from the last bench session (62.5 kg × 6).
    expect(we.sets[0]).toMatchObject({ weightKg: 62.5, reps: 6 });

    const withSet = await ctx
      .http()
      .post(`/api/workouts/${id}/exercises/${we.id}/sets`)
      .set(auth(lifter))
      .send({ weightKg: 50 })
      .expect(201);
    const sets: SetBody[] = withSet.body.exercises[0].sets;
    expect(sets).toHaveLength(3);
    expect(sets[2]).toMatchObject({ weightKg: 50, reps: 6 });

    const removed = await ctx
      .http()
      .delete(`/api/workouts/${id}/sets/${sets[2].id}`)
      .set(auth(lifter))
      .expect(200);
    expect(removed.body.exercises[0].sets).toHaveLength(2);

    const discarded = await ctx
      .http()
      .post(`/api/workouts/${id}/discard`)
      .set(auth(lifter))
      .expect(200);
    expect(discarded.body.status).toBe('DISCARDED');

    const list = await ctx.http().get('/api/workouts').set(auth(lifter)).expect(200);
    expect(list.body.items.map((w: { id: string }) => w.id)).not.toContain(id);
    const onlyDiscarded = await ctx
      .http()
      .get('/api/workouts?status=DISCARDED')
      .set(auth(lifter))
      .expect(200);
    expect(onlyDiscarded.body.total).toBe(1);
  });

  it('paginates history with totals', async () => {
    const page = await ctx
      .http()
      .get('/api/workouts?limit=2&offset=0')
      .set(auth(lifter))
      .expect(200);
    expect(page.body.total).toBe(3);
    expect(page.body.items).toHaveLength(2);
    expect(page.body.items[0]).toMatchObject({ id: secondId, completedSets: 3, volumeKg: 1125 });
    await ctx.http().get('/api/workouts?limit=500').set(auth(lifter)).expect(400);
  });

  it('deletes a workout together with the records it set', async () => {
    await ctx.http().delete(`/api/workouts/${secondId}`).set(auth(lifter)).expect(204);
    await ctx.http().get(`/api/workouts/${secondId}`).set(auth(lifter)).expect(404);
    const records = await ctx.http().get('/api/records').set(auth(lifter)).expect(200);
    expect(records.body.every((r: { workoutId: string }) => r.workoutId !== secondId)).toBe(true);
  });

  it('keeps workouts when their routine is deleted', async () => {
    await ctx.http().delete(`/api/routines/${routineId}`).set(auth(lifter)).expect(204);
    const w = await ctx.http().get(`/api/workouts/${firstId}`).set(auth(lifter)).expect(200);
    expect(w.body.routineId).toBeNull();
  });
});
