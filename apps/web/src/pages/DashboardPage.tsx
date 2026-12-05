import { Link, useNavigate } from 'react-router';
import {
  useActiveWorkout,
  useRecords,
  useRoutines,
  useStartWorkout,
  useStatsSummary,
  useWeeklyVolume,
  useWorkouts,
} from '../api/hooks';
import type { Routine } from '../api/types';
import { useAuth } from '../auth/useAuth';
import { FlameIcon, PlayIcon, TrophyIcon } from '../components/icons';
import { ProgressRing } from '../components/ProgressRing';
import { EmptyState, ErrorBox, SectionHeader, Spinner, StatTile } from '../components/ui';
import { WeeklyVolumeChart } from '../components/WeeklyVolumeChart';
import { RECORD_LABEL, recordValue, relativeDays, shortDate, volume } from '../lib/format';

function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Suggests the routine that was performed longest ago (never-done routines first). */
function nextRoutine(routines: Routine[]): Routine | undefined {
  return [...routines].sort((a, b) => {
    if (!a.lastPerformedAt) return -1;
    if (!b.lastPerformedAt) return 1;
    return a.lastPerformedAt.localeCompare(b.lastPerformedAt);
  })[0];
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const summary = useStatsSummary();
  const weekly = useWeeklyVolume(8);
  const routines = useRoutines();
  const records = useRecords(5);
  const recent = useWorkouts({ status: 'COMPLETED', limit: 4 });
  const active = useActiveWorkout();
  const start = useStartWorkout();

  const startRoutine = (routineId: string) =>
    start.mutate({ routineId }, { onSuccess: (w) => navigate(`/workouts/${w.id}`) });

  const up = routines.data ? nextRoutine(routines.data) : undefined;
  const hasActive = !!active.data?.workout;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium text-stone-500">
          {new Date().toLocaleDateString(undefined, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </p>
        <h1 className="page-title">
          {greeting()}, {user?.displayName.split(' ')[0]}
        </h1>
      </div>

      {summary.isPending ? (
        <Spinner />
      ) : summary.error ? (
        <ErrorBox error={summary.error} />
      ) : (
        <section aria-label="This week" className="grid grid-cols-3 gap-3 lg:grid-cols-4">
          <div className="card col-span-3 flex items-center gap-4 p-4 lg:col-span-1">
            <ProgressRing value={summary.data.thisWeek} goal={summary.data.weeklyGoal} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                This week
              </p>
              <p className="mt-1 text-sm text-stone-700">
                {summary.data.currentWeekMet
                  ? 'Weekly goal reached. Nice.'
                  : `${summary.data.weeklyGoal - summary.data.thisWeek} more to hit your goal`}
              </p>
            </div>
          </div>
          <StatTile
            label="Streak"
            value={`${summary.data.streakWeeks} wk`}
            hint="Weeks in a row at goal"
            icon={<FlameIcon size={18} className="text-ember-600" />}
          />
          <StatTile
            label="Last 7 days"
            value={volume(summary.data.volumeLast7DaysKg)}
            hint="Total volume lifted"
          />
          <StatTile
            label="Workouts"
            value={summary.data.totalWorkouts}
            hint={
              summary.data.lastWorkoutAt
                ? `Last ${relativeDays(summary.data.lastWorkoutAt)}`
                : 'None yet'
            }
          />
        </section>
      )}

      <section>
        <SectionHeader
          title="Start a session"
          action={
            <Link to="/routines" className="text-sm font-semibold text-ember-700 hover:underline">
              All routines
            </Link>
          }
        />
        <ErrorBox error={start.error} className="mb-3" />
        {routines.isPending ? (
          <Spinner />
        ) : routines.data?.length ? (
          <div className="grid gap-3 sm:grid-cols-3">
            {routines.data.map((r) => (
              <article
                key={r.id}
                className={`card flex flex-col p-4 ${r.id === up?.id && !hasActive ? 'ring-2 ring-ember-500' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-stone-900">
                    <Link to={`/routines/${r.id}`} className="hover:underline">
                      {r.name}
                    </Link>
                  </h3>
                  {r.id === up?.id && !hasActive && (
                    <span className="rounded-full bg-ember-100 px-2 py-0.5 text-xs font-semibold text-ember-700">
                      Up next
                    </span>
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-stone-600">
                  {r.exercises.map((e) => e.exercise.name).join(' · ')}
                </p>
                <p className="mt-2 text-xs text-stone-500">
                  {r.lastPerformedAt
                    ? `Last done ${relativeDays(r.lastPerformedAt)}`
                    : 'Not done yet'}
                </p>
                <button
                  type="button"
                  className="btn-dark mt-4"
                  disabled={start.isPending || hasActive}
                  onClick={() => startRoutine(r.id)}
                  title={hasActive ? 'Finish your current workout first' : undefined}
                >
                  <PlayIcon size={16} /> Start {r.name}
                </button>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No routines yet"
            action={
              <Link to="/routines/new" className="btn-primary">
                Build your first routine
              </Link>
            }
          >
            A routine is a template like “Push day”. RepLadder uses it to plan the weight and reps
            for every set.
          </EmptyState>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section className="card p-5">
          <SectionHeader title="Weekly volume" />
          {weekly.isPending ? (
            <Spinner />
          ) : weekly.data ? (
            <WeeklyVolumeChart weeks={weekly.data} />
          ) : (
            <ErrorBox error={weekly.error} />
          )}
        </section>

        <section className="card p-5">
          <SectionHeader title="Recent PRs" />
          {records.isPending ? (
            <Spinner />
          ) : records.data?.length ? (
            <ul className="space-y-3">
              {records.data.map((r) => (
                <li key={r.id} className="flex items-start gap-3">
                  <span className="mt-0.5 rounded-lg bg-amber-100 p-1.5 text-amber-700">
                    <TrophyIcon size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-stone-900">
                      <Link to={`/exercises/${r.exercise.id}`} className="hover:underline">
                        {r.exercise.name}
                      </Link>
                    </p>
                    <p className="text-xs text-stone-500">
                      {RECORD_LABEL[r.type]} · {recordValue(r.type, r.value, r.reps)} ·{' '}
                      {shortDate(r.achievedAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-stone-500">Beat a previous best and it shows up here.</p>
          )}
        </section>
      </div>

      <section>
        <SectionHeader
          title="Recent workouts"
          action={
            <Link to="/history" className="text-sm font-semibold text-ember-700 hover:underline">
              History
            </Link>
          }
        />
        {recent.data?.items.length ? (
          <ul className="card divide-y divide-stone-100">
            {recent.data.items.map((w) => (
              <li key={w.id}>
                <Link
                  to={`/workouts/${w.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50"
                >
                  <span>
                    <span className="block font-semibold text-stone-900">{w.name}</span>
                    <span className="block text-xs text-stone-500">
                      {shortDate(w.finishedAt ?? w.startedAt)} · {w.completedSets} sets ·{' '}
                      {volume(w.volumeKg)}
                    </span>
                  </span>
                  {w.recordCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                      <TrophyIcon size={12} /> {w.recordCount}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          !recent.isPending && (
            <p className="text-sm text-stone-500">Completed workouts will appear here.</p>
          )
        )}
      </section>
    </div>
  );
}
