/**
 * Browser smoke test + README screenshots.
 *
 * Drives the real app in Chromium: registers a new user, builds a routine,
 * logs and finishes a workout, then signs in as the demo user and captures
 * screenshots of the main screens (desktop and mobile). Fails if any page logs
 * a console error or an uncaught exception, or if an API call returns 5xx.
 *
 * Prerequisites: API on :3000 with demo data (npm run db:seed) and the web app
 * served on BASE_URL (default http://127.0.0.1:4173 via `npm run preview -w apps/web`).
 *
 *   npx playwright install chromium   # once, or set CHROME_PATH
 *   npm run smoke
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
const SHOTS = process.env.SCREENSHOT_DIR ?? 'docs/screenshots';
const problems = [];
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
);

function watch(page, label) {
  page.on(
    'console',
    (m) => m.type() === 'error' && problems.push(`[${label}] console: ${m.text()}`),
  );
  page.on('pageerror', (e) => problems.push(`[${label}] pageerror: ${e.message}`));
  page.on(
    'response',
    (r) => r.status() >= 500 && problems.push(`[${label}] ${r.status()} ${r.url()}`),
  );
  page.on('dialog', (d) => d.accept());
}

let current = null;
async function step(name, fn) {
  process.stdout.write(`• ${name} … `);
  try {
    await fn();
  } catch (err) {
    if (current) await current.screenshot({ path: `${SHOTS}/failure.png` }).catch(() => {});
    console.log('FAILED');
    console.error(problems.join('\n'));
    throw err;
  }
  console.log('ok');
}

// ---------------------------------------------------------------- new user flow
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await ctx.newPage();
current = page;
watch(page, 'new-user');
const email = `smoke-${Date.now()}@example.com`;

await step('register a new account', async () => {
  await page.goto(`${BASE}/register`);
  await page.getByLabel('Name').fill('Smoke Tester');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('smoke-test-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL(`${BASE}/`);
  await page.getByText('No routines yet').waitFor();
  await page.getByRole('link', { name: 'Build your first routine' }).click();
  await page.waitForURL(`${BASE}/routines/new`);
});

await step('reject an invalid routine on the client', async () => {
  await page.getByRole('button', { name: 'Save routine' }).click();
  await page.getByText('Give the routine a name.').waitFor();
});

await step('build a routine with two exercises', async () => {
  await page.getByPlaceholder('e.g. Push day').fill('Upper A');
  await page
    .getByRole('list', { name: 'Exercises' })
    .getByRole('button', { name: /Bench Press/ })
    .click();
  await page.getByRole('button', { name: 'Add exercise' }).click();
  await page.getByLabel('Search exercises').fill('row');
  await page
    .getByRole('list', { name: 'Exercises' })
    .getByRole('button', { name: /Barbell Row/ })
    .click();
  await page.getByLabel('Bench Press Start').fill('50');
  await page.getByLabel('Bench Press Max reps').fill('8');
  await page.getByRole('button', { name: 'Save routine' }).click();
  await page.getByRole('heading', { name: 'Next session plan' }).waitFor();
  await page.getByText('3 × 6 @ 50 kg').waitFor();
});

await step('start the workout and log every set', async () => {
  await page.getByRole('button', { name: 'Start workout' }).click();
  await page.waitForURL(/\/workouts\//);
  const ticks = page.getByRole('button', { name: /^Complete set/ });
  await ticks.first().waitFor();
  const total = await ticks.count();
  // Tick quickly, as a lifter would; edits are queued so none get lost.
  for (let i = 0; i < total; i += 1) await ticks.first().click();
  await page
    .getByRole('button', { name: /^Undo set/ })
    .nth(total - 1)
    .waitFor();
  await page.getByText(`${total} of ${total} sets done`).waitFor();
  await page.getByRole('timer').waitFor();
});

await step('finish the workout and see the summary', async () => {
  await page.getByRole('button', { name: 'Finish workout' }).click();
  await page.getByText('Completed', { exact: true }).waitFor();
});

await step('dashboard reflects the new workout', async () => {
  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByText('1/3').waitFor();
});

await step('sign out', async () => {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL(`${BASE}/login`);
});
await ctx.close();

// ---------------------------------------------------------------- demo user screenshots
async function signedIn(viewport, label, scale = 1) {
  const c = await browser.newContext({ viewport, deviceScaleFactor: scale });
  const p = await c.newPage();
  watch(p, label);
  await p.goto(`${BASE}/login`);
  await p.getByLabel('Email').fill('alex@repladder.dev');
  await p.getByLabel('Password').fill('repladder-demo');
  await p.getByRole('button', { name: 'Sign in' }).click();
  await p.waitForURL(`${BASE}/`);
  await p.getByRole('heading', { name: 'Weekly volume' }).waitFor();
  return { c, p };
}

const settle = (p) => p.waitForLoadState('networkidle').then(() => p.waitForTimeout(300));

await step('desktop screenshots', async () => {
  const { c, p } = await signedIn({ width: 1280, height: 860 }, 'desktop');
  await settle(p);
  await p.screenshot({ path: `${SHOTS}/dashboard.png`, fullPage: true });

  await p.getByRole('link', { name: 'Routines', exact: true }).first().click();
  await p.getByRole('link', { name: /Push/ }).first().click();
  await p.getByRole('heading', { name: 'Next session plan' }).waitFor();
  await settle(p);
  await p.screenshot({ path: `${SHOTS}/routine-plan.png`, fullPage: true });

  await p.getByRole('link', { name: 'Bench Press' }).first().click();
  await p.getByRole('heading', { name: 'Sessions' }).waitFor();
  await settle(p);
  await p.screenshot({ path: `${SHOTS}/exercise-progress.png`, fullPage: false });

  await p.getByRole('link', { name: 'History' }).first().click();
  await p.getByRole('heading', { name: 'History' }).waitFor();
  await p.getByRole('link', { name: /Legs/ }).first().click();
  await p.getByText('Completed', { exact: true }).waitFor();
  await settle(p);
  await p.screenshot({ path: `${SHOTS}/workout-summary.png`, fullPage: false });

  await p.getByRole('link', { name: 'Today' }).first().click();
  await p
    .getByRole('button', { name: /^Start / })
    .first()
    .waitFor();
  await p
    .locator('article', { has: p.getByText('Up next') })
    .getByRole('button')
    .click();
  await p.waitForURL(/\/workouts\//);
  await p.getByRole('button', { name: 'Complete set 1' }).first().click();
  await p.waitForResponse((r) => r.url().includes('/sets/'));
  await p.getByRole('button', { name: 'Complete set 2' }).first().click();
  await p.waitForResponse((r) => r.url().includes('/sets/'));
  await settle(p);
  await p.screenshot({ path: `${SHOTS}/workout-logger.png`, fullPage: false });
  await c.close();
});

await step('mobile screenshots', async () => {
  const { c, p } = await signedIn({ width: 390, height: 844 }, 'mobile', 2);
  await p.getByText('in progress').first().waitFor();
  await settle(p);
  await p.screenshot({ path: `${SHOTS}/mobile-dashboard.png` });
  await p.getByRole('link', { name: /Resume/ }).click();
  await p.getByRole('button', { name: 'Finish workout' }).waitFor();
  await settle(p);
  await p.screenshot({ path: `${SHOTS}/mobile-workout.png` });

  // Leave the demo data as we found it.
  await p.getByRole('button', { name: 'Discard' }).click();
  await p.waitForURL(`${BASE}/`);
  await c.close();
});

await browser.close();

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('\nBrowser smoke test passed with no console errors.');
