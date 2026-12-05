import { auth, createTestApp, registerUser, TestContext, TestUser } from './helpers';

describe('Exercises & routines (e2e)', () => {
  let ctx: TestContext;
  let alice: TestUser;
  let bob: TestUser;

  const slot = (exerciseId: string, extra: Record<string, unknown> = {}) => ({
    exerciseId,
    targetSets: 3,
    repMin: 6,
    repMax: 10,
    incrementKg: 2.5,
    startWeightKg: 60,
    ...extra,
  });

  beforeAll(async () => {
    ctx = await createTestApp();
    alice = await registerUser(ctx, 'Alice');
    bob = await registerUser(ctx, 'Bob');
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  describe('exercises', () => {
    let customId: string;

    it('lists built-in exercises with search and muscle filters', async () => {
      const all = await ctx.http().get('/api/exercises').set(auth(alice)).expect(200);
      expect(all.body).toHaveLength(4);
      expect(all.body[0]).toMatchObject({ name: 'Back Squat', custom: false });

      const search = await ctx.http().get('/api/exercises?search=row').set(auth(alice)).expect(200);
      expect(search.body.map((e: { name: string }) => e.name)).toEqual(['Barbell Row']);

      const back = await ctx
        .http()
        .get('/api/exercises?muscleGroup=BACK')
        .set(auth(alice))
        .expect(200);
      expect(back.body).toHaveLength(2);
    });

    it('treats LIKE wildcards in search literally', async () => {
      const res = await ctx.http().get('/api/exercises?search=%25').set(auth(alice)).expect(200);
      expect(res.body).toEqual([]);
    });

    it('creates a custom exercise visible only to its owner', async () => {
      const res = await ctx
        .http()
        .post('/api/exercises')
        .set(auth(alice))
        .send({ name: 'Landmine Press', muscleGroup: 'SHOULDERS', equipment: 'BARBELL' })
        .expect(201);
      customId = res.body.id;
      expect(res.body.custom).toBe(true);

      await ctx.http().get(`/api/exercises/${customId}`).set(auth(alice)).expect(200);
      await ctx.http().get(`/api/exercises/${customId}`).set(auth(bob)).expect(404);
      const bobs = await ctx.http().get('/api/exercises').set(auth(bob)).expect(200);
      expect(bobs.body).toHaveLength(4);
    });

    it('refuses duplicate names, including clashes with built-ins', async () => {
      await ctx
        .http()
        .post('/api/exercises')
        .set(auth(alice))
        .send({ name: 'landmine press', muscleGroup: 'SHOULDERS', equipment: 'BARBELL' })
        .expect(409);
      await ctx
        .http()
        .post('/api/exercises')
        .set(auth(alice))
        .send({ name: 'BENCH PRESS', muscleGroup: 'CHEST', equipment: 'BARBELL' })
        .expect(409);
    });

    it('validates enums and ids', async () => {
      await ctx
        .http()
        .post('/api/exercises')
        .set(auth(alice))
        .send({ name: 'Thing', muscleGroup: 'NECK', equipment: 'BARBELL' })
        .expect(400);
      await ctx.http().get('/api/exercises/not-a-uuid').set(auth(alice)).expect(400);
    });

    it('does not allow changing built-in exercises', async () => {
      await ctx
        .http()
        .patch(`/api/exercises/${ctx.exercises['Bench Press']}`)
        .set(auth(alice))
        .send({ name: 'My Bench' })
        .expect(403);
    });

    it('lets the owner rename, and others cannot', async () => {
      await ctx
        .http()
        .patch(`/api/exercises/${customId}`)
        .set(auth(bob))
        .send({ name: 'Hijack' })
        .expect(404);
      const res = await ctx
        .http()
        .patch(`/api/exercises/${customId}`)
        .set(auth(alice))
        .send({ name: 'Landmine Press (half-kneeling)' })
        .expect(200);
      expect(res.body.name).toBe('Landmine Press (half-kneeling)');
    });

    it('refuses to delete an exercise that a routine uses, then deletes it once unused', async () => {
      const routine = await ctx
        .http()
        .post('/api/routines')
        .set(auth(alice))
        .send({ name: 'Temp', exercises: [slot(customId)] })
        .expect(201);
      await ctx.http().delete(`/api/exercises/${customId}`).set(auth(alice)).expect(409);
      await ctx.http().delete(`/api/routines/${routine.body.id}`).set(auth(alice)).expect(204);
      await ctx.http().delete(`/api/exercises/${customId}`).set(auth(alice)).expect(204);
    });
  });

  describe('routines', () => {
    let routineId: string;

    it('creates a routine with ordered exercises', async () => {
      const res = await ctx
        .http()
        .post('/api/routines')
        .set(auth(alice))
        .send({
          name: 'Upper A',
          notes: 'Heavy day',
          exercises: [
            slot(ctx.exercises['Bench Press']),
            slot(ctx.exercises['Barbell Row'], { repMin: 8, repMax: 12, restSeconds: 120 }),
          ],
        })
        .expect(201);
      routineId = res.body.id;
      expect(res.body.exercises.map((e: { position: number }) => e.position)).toEqual([0, 1]);
      expect(res.body.exercises[1]).toMatchObject({ repMin: 8, repMax: 12, restSeconds: 120 });
      expect(res.body.exercises[0].incrementKg).toBe(2.5);
      expect(res.body.lastPerformedAt).toBeNull();
    });

    it('rejects an inverted rep range, empty lists and unknown exercises', async () => {
      const bad = await ctx
        .http()
        .post('/api/routines')
        .set(auth(alice))
        .send({
          name: 'Bad',
          exercises: [slot(ctx.exercises['Bench Press'], { repMin: 12, repMax: 8 })],
        })
        .expect(400);
      expect(bad.body.message).toContain('repMin must not exceed repMax');

      await ctx
        .http()
        .post('/api/routines')
        .set(auth(alice))
        .send({ name: 'Empty', exercises: [] })
        .expect(400);

      await ctx
        .http()
        .post('/api/routines')
        .set(auth(alice))
        .send({ name: 'Ghost', exercises: [slot('9a1d9e0e-5b7a-4c39-9c3e-000000000000')] })
        .expect(400);
    });

    it('refuses another user’s custom exercise', async () => {
      const bobsOwn = await ctx
        .http()
        .post('/api/exercises')
        .set(auth(bob))
        .send({ name: 'Bob Curl', muscleGroup: 'BICEPS', equipment: 'DUMBBELL' })
        .expect(201);
      await ctx
        .http()
        .post('/api/routines')
        .set(auth(alice))
        .send({ name: 'Sneaky', exercises: [slot(bobsOwn.body.id)] })
        .expect(400);
    });

    it('rejects a duplicate routine name for the same user only', async () => {
      await ctx
        .http()
        .post('/api/routines')
        .set(auth(alice))
        .send({ name: 'upper a', exercises: [slot(ctx.exercises['Bench Press'])] })
        .expect(409);
      await ctx
        .http()
        .post('/api/routines')
        .set(auth(bob))
        .send({ name: 'Upper A', exercises: [slot(ctx.exercises['Bench Press'])] })
        .expect(201);
    });

    it('replaces the exercise list on PUT', async () => {
      const res = await ctx
        .http()
        .put(`/api/routines/${routineId}`)
        .set(auth(alice))
        .send({
          name: 'Upper A',
          exercises: [slot(ctx.exercises['Lat Pulldown']), slot(ctx.exercises['Bench Press'])],
        })
        .expect(200);
      expect(
        res.body.exercises.map((e: { exercise: { name: string } }) => e.exercise.name),
      ).toEqual(['Lat Pulldown', 'Bench Press']);
      expect(res.body.notes).toBeNull();
    });

    it('hides routines from other users', async () => {
      await ctx.http().get(`/api/routines/${routineId}`).set(auth(bob)).expect(404);
      await ctx.http().delete(`/api/routines/${routineId}`).set(auth(bob)).expect(404);
      const bobs = await ctx.http().get('/api/routines').set(auth(bob)).expect(200);
      expect(bobs.body.map((r: { id: string }) => r.id)).not.toContain(routineId);
    });

    it('previews the first session at the start weight', async () => {
      const res = await ctx
        .http()
        .get(`/api/routines/${routineId}/next`)
        .set(auth(alice))
        .expect(200);
      expect(res.body.exercises[0].suggestion).toMatchObject({
        weightKg: 60,
        reps: 6,
        reason: 'FIRST_SESSION',
      });
    });
  });
});
