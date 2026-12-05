import { auth, createTestApp, registerUser, TestContext } from './helpers';

describe('Auth & profile (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('GET /api/health is public and reports the database', async () => {
    const res = await ctx.http().get('/api/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', database: 'up' });
  });

  it('registers a user, normalising the email, and never returns the hash', async () => {
    const res = await ctx
      .http()
      .post('/api/auth/register')
      .send({ email: '  Lifter@Example.COM ', password: 'longenough1', displayName: 'Lifter' })
      .expect(400); // whitespace is not a valid email

    expect(res.body.message).toEqual(expect.arrayContaining(['email must be an email']));

    const ok = await ctx
      .http()
      .post('/api/auth/register')
      .send({ email: 'Lifter@Example.COM', password: 'longenough1', displayName: 'Lifter' })
      .expect(201);
    expect(ok.body.accessToken).toEqual(expect.any(String));
    expect(ok.body.user).toMatchObject({
      email: 'lifter@example.com',
      displayName: 'Lifter',
      weeklyGoal: 3,
      timezone: 'UTC',
    });
    expect(JSON.stringify(ok.body)).not.toContain('passwordHash');
  });

  it('rejects a duplicate email regardless of case with 409', async () => {
    const res = await ctx
      .http()
      .post('/api/auth/register')
      .send({ email: 'LIFTER@example.com', password: 'longenough1', displayName: 'Again' })
      .expect(409);
    expect(res.body).toMatchObject({
      statusCode: 409,
      error: 'CONFLICT',
      path: '/api/auth/register',
    });
  });

  it('validates the registration payload and rejects unknown fields', async () => {
    const res = await ctx
      .http()
      .post('/api/auth/register')
      .send({ email: 'x@y.co', password: 'short', displayName: '', isAdmin: true })
      .expect(400);
    expect(res.body.message).toEqual(
      expect.arrayContaining([
        'property isAdmin should not exist',
        'password must be longer than or equal to 8 characters',
      ]),
    );
  });

  it('logs in with correct credentials', async () => {
    const res = await ctx
      .http()
      .post('/api/auth/login')
      .send({ email: 'lifter@example.com', password: 'longenough1' })
      .expect(200);
    expect(res.body.user.email).toBe('lifter@example.com');
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    const wrong = await ctx
      .http()
      .post('/api/auth/login')
      .send({ email: 'lifter@example.com', password: 'nope-nope' })
      .expect(401);
    const unknown = await ctx
      .http()
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'nope-nope' })
      .expect(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  it('protects private routes', async () => {
    await ctx.http().get('/api/me').expect(401);
    await ctx.http().get('/api/me').set('Authorization', 'Bearer not-a-jwt').expect(401);
    await ctx.http().get('/api/me').set('Authorization', 'Basic abc').expect(401);
  });

  it('reads and updates the profile', async () => {
    const user = await registerUser(ctx, 'Profile Person');
    const me = await ctx.http().get('/api/me').set(auth(user)).expect(200);
    expect(me.body.displayName).toBe('Profile Person');

    const updated = await ctx
      .http()
      .patch('/api/me')
      .set(auth(user))
      .send({ weeklyGoal: 4, timezone: 'Asia/Kuala_Lumpur', displayName: 'P2' })
      .expect(200);
    expect(updated.body).toMatchObject({
      weeklyGoal: 4,
      timezone: 'Asia/Kuala_Lumpur',
      displayName: 'P2',
    });
  });

  it('rejects an unknown time zone and an out-of-range weekly goal', async () => {
    const user = await registerUser(ctx);
    const res = await ctx
      .http()
      .patch('/api/me')
      .set(auth(user))
      .send({ timezone: 'Mars/Olympus', weeklyGoal: 30 })
      .expect(400);
    expect(res.body.message).toEqual(
      expect.arrayContaining([
        expect.stringContaining('valid IANA time zone'),
        'weeklyGoal must not be greater than 14',
      ]),
    );
  });
});

describe('Auth rate limiting (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp({ AUTH_RATE_LIMIT: '3' });
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('returns 429 after too many login attempts from one client', async () => {
    const attempt = () =>
      ctx.http().post('/api/auth/login').send({ email: 'a@b.co', password: 'whatever1' });
    for (let i = 0; i < 3; i += 1) expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
  });
});
