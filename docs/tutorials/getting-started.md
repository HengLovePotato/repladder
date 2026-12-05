# Tutorial: from zero to your first PR

In about fifteen minutes you will run RepLadder locally, build a routine, log two sessions and
watch the app raise the weight and record a personal record. You need Node.js 22 and
PostgreSQL 16 (or Docker; see the [main README](../../README.md#quick-start)).

## 1. Start the app

```bash
git clone https://github.com/YOUR-USERNAME/repladder.git
cd repladder
npm ci
cp apps/api/.env.example apps/api/.env       # adjust DATABASE_URL if needed
createdb repladder                            # or use psql: CREATE DATABASE repladder;
npm run db:migrate
npm run db:seed                               # exercise library + demo users
npm run dev:api                               # terminal 1 → http://localhost:3000
npm run dev:web                               # terminal 2 → http://localhost:5173
```

Open http://localhost:5173. You should see the sign-in screen.

## 2. Create your account

Click **Create an account**, enter a name, email and a password of at least eight characters.
You land on **Today**, which is empty because you have no routines yet.

## 3. Build a routine

1. Click **Build your first routine**.
2. Name it `Full body`.
3. Pick **Bench Press** from the list. Set **Min reps** to `5`, **Max reps** to `8`,
   **Start** to `40` kg and keep the **Increment** at `2.5` kg.
4. Click **Add exercise**, search `squat`, pick **Back Squat** and set its start weight to `60`.
5. Click **Save routine**.

The routine page shows the **Next session plan**: `3 × 5 @ 40 kg` for bench, labelled
**First session**. Nothing is logged yet, so the plan uses your start weights.

## 4. Log your first session

1. Click **Start workout**. Every set is pre-filled with the plan.
2. Change the reps of each bench set to `8` and tap the **✓** button on each. A rest timer
   starts after every tick.
3. Tick the squat sets as they are.
4. Click **Finish workout**.

The summary shows your sets and total volume. There are no PRs yet: the first session only sets
a baseline.

## 5. See the ladder move

Go back to **Routines → Full body**. Because every bench set reached the top of the 5–8 range,
the plan now says **Add weight: 3 × 5 @ 42.5 kg**. Squat (5 reps, bottom of the range) says
**Add reps: aim for 6**.

Start the routine again, tick every set as pre-filled and finish. The summary now lists a
**Heaviest weight** record for bench press: 42.5 kg, up from 40 kg.

## 6. Explore

- **Today** shows your weekly goal ring, streak and weekly volume by muscle group.
- **Exercises → Bench Press** charts estimated 1RM, top set and volume per session.
- **Settings** sets your weekly goal and time zone (weeks start on Monday in that zone).

Next: read [how progression works](../explanation/progression.md), or sign in as
`alex@repladder.dev` / `repladder-demo` to explore eight weeks of seeded history.
