import { auth, createTestApp, registerUser, TestContext, TestUser } from './helpers';

const DAY = 86_400_000;

describe('Stats (e2e)', () => {
  let ctx: TestContext;
  let user: TestUser;

  /** Inserts a completed workout with one bench set, finished `daysAgo` days ago. */
  async function completedWorkout(daysAgo: number, weightKg = 100, reps = 5) {
    const finished = new Date(Date.now() - daysAgo * DAY);
    const [w] = await ctx.ds.query(
      `INSERT INTO workouts (owner_id, name, status, started_at, finished_at)
       VALUES ($1, 'Seeded', 'COMPLETED', $2, $2) RETURNING id`,
      [user.id, finished],
    );
    const [we] = await ctx.ds.query(
      `INSERT INTO workout_exercises (workout_id, exercise_id, position)
       VALUES ($1, $2, 0) RETURNING id`,
      [w.id, ctx.exercises['Bench Press']],
    );
    await ctx.ds.query(
      `INSERT INTO workout_sets (workout_exercise_id, set_number, weight_kg, reps, completed, completed_at)
       VALUES ($1, 1, $2, $3, true, $4)`,
      [we.id, weightKg, reps, finished],
    );
  }

  beforeAll(async () => {
    ctx = await createTestApp();
    user = await registerUser(ctx);
    await ctx.http().patch('/api/me').set(auth(user)).send({ weeklyGoal: 1 }).expect(200);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('starts empty', async () => {
    const res = await ctx.http().get('/api/stats/summary').set(auth(user)).expect(200);
    expect(res.body).toMatchObject({
      weeklyGoal: 1,
      thisWeek: 0,
      streakWeeks: 0,
      totalWorkouts: 0,
      volumeLast7DaysKg: 0,
      lastWorkoutAt: null,
    });
  });

  it('counts a weekly streak across past weeks', async () => {
    // One workout in each of the previous three weeks (goal is 1 per week).
    await completedWorkout(7);
    await completedWorkout(14);
    await completedWorkout(21);
    const res = await ctx.http().get('/api/stats/summary').set(auth(user)).expect(200);
    expect(res.body.totalWorkouts).toBe(3);
    expect(res.body.streakWeeks).toBeGreaterThanOrEqual(2);
    expect(res.body.streakWeeks).toBeLessThanOrEqual(3);
  });

  it('includes the current week once the goal is met and sums 7-day volume', async () => {
    await completedWorkout(0, 80, 10);
    const res = await ctx.http().get('/api/stats/summary').set(auth(user)).expect(200);
    expect(res.body.thisWeek).toBe(1);
    expect(res.body.currentWeekMet).toBe(true);
    expect(res.body.volumeLast7DaysKg).toBe(800);
    expect(res.body.streakWeeks).toBeGreaterThanOrEqual(3);
  });

  it('buckets weekly volume by muscle group, oldest week first', async () => {
    const res = await ctx
      .http()
      .get('/api/stats/weekly-volume?weeks=4')
      .set(auth(user))
      .expect(200);
    expect(res.body).toHaveLength(4);
    const current = res.body[3];
    expect(current).toMatchObject({ workouts: 1, volumeKg: 800, byMuscle: { CHEST: 800 } });
    const total = res.body.reduce((n: number, w: { volumeKg: number }) => n + w.volumeKg, 0);
    expect(total).toBe(800 + 500 * 3);
    expect(res.body[0].weekStart < res.body[3].weekStart).toBe(true);
  });

  it('validates the week count', async () => {
    await ctx.http().get('/api/stats/weekly-volume?weeks=0').set(auth(user)).expect(400);
    await ctx.http().get('/api/stats/weekly-volume?weeks=abc').set(auth(user)).expect(400);
  });
});
