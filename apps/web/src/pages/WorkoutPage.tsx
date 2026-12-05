import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client';
import { useDeleteWorkout, useWorkout, useWorkoutMutation } from '../api/hooks';
import type { Workout, WorkoutExercise } from '../api/types';
import { ExercisePicker } from '../components/ExercisePicker';
import { CheckIcon, PlusIcon, TrashIcon, TrophyIcon } from '../components/icons';
import { RestTimer } from '../components/RestTimer';
import { SetRow, type SetChange } from '../components/SetRow';
import { SuggestionBadge } from '../components/SuggestionBadge';
import { ErrorBox, Spinner, StatTile } from '../components/ui';
import { clock, duration, kg, longDate, RECORD_LABEL, recordValue, volume } from '../lib/format';

/** Wall-clock helper kept outside components so render stays pure. */
const timestamp = () => Date.now();

export function WorkoutPage() {
  const { id = '' } = useParams();
  const { data, isPending, error } = useWorkout(id);
  if (isPending) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return data.status === 'IN_PROGRESS' ? (
    <ActiveWorkout workout={data} />
  ) : (
    <WorkoutSummary workout={data} />
  );
}

function useTicker(ms: number) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setTick((n) => n + 1), ms);
    return () => window.clearInterval(t);
  }, [ms]);
}

function ActiveWorkout({ workout }: { workout: Workout }) {
  const navigate = useNavigate();
  const id = workout.id;
  const [picking, setPicking] = useState(false);
  const [rest, setRest] = useState<{ seconds: number; startedAt: number } | null>(null);
  const [notes, setNotes] = useState(workout.notes ?? '');
  useTicker(30_000);

  const updateSet = useWorkoutMutation(
    id,
    ({ setId, change }: { setId: string; change: SetChange }) =>
      api<Workout>(`/workouts/${id}/sets/${setId}`, { method: 'PATCH', body: change }),
  );
  const removeSet = useWorkoutMutation(id, (setId: string) =>
    api<Workout>(`/workouts/${id}/sets/${setId}`, { method: 'DELETE' }),
  );
  const addSet = useWorkoutMutation(id, (weId: string) =>
    api<Workout>(`/workouts/${id}/exercises/${weId}/sets`, { method: 'POST', body: {} }),
  );
  const addExercise = useWorkoutMutation(id, (exerciseId: string) =>
    api<Workout>(`/workouts/${id}/exercises`, { method: 'POST', body: { exerciseId } }),
  );
  const removeExercise = useWorkoutMutation(id, (weId: string) =>
    api<Workout>(`/workouts/${id}/exercises/${weId}`, { method: 'DELETE' }),
  );
  const saveNotes = useWorkoutMutation(id, (text: string) =>
    api<Workout>(`/workouts/${id}`, { method: 'PATCH', body: { notes: text } }),
  );
  const complete = useWorkoutMutation(id, () =>
    api<Workout>(`/workouts/${id}/complete`, { method: 'POST' }),
  );
  const discard = useWorkoutMutation(id, () =>
    api<Workout>(`/workouts/${id}/discard`, { method: 'POST' }),
  );

  const allSets = workout.exercises.flatMap((e) => e.sets);
  const done = allSets.filter((s) => s.completed).length;
  const busyError =
    updateSet.error ??
    removeSet.error ??
    addSet.error ??
    addExercise.error ??
    removeExercise.error ??
    complete.error ??
    discard.error;

  const onSetChange = (we: WorkoutExercise, setId: string, change: SetChange) => {
    updateSet.mutate({ setId, change });
    if (change.completed) setRest({ seconds: we.restSeconds, startedAt: timestamp() });
  };

  return (
    <div className="space-y-5 pb-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-ember-700">
            In progress · {duration(workout.startedAt, null)}
          </p>
          <h1 className="page-title">{workout.name}</h1>
          <p className="mt-1 text-sm text-stone-500">
            {done} of {allSets.length} sets done · {volume(workout.totals.volumeKg)}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-ghost"
            disabled={discard.isPending}
            onClick={() => {
              if (window.confirm('Discard this workout? Logged sets will not count.')) {
                discard.mutate(undefined, { onSuccess: () => navigate('/') });
              }
            }}
          >
            Discard
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={complete.isPending || done === 0}
            title={done === 0 ? 'Complete at least one set first' : undefined}
            onClick={() => complete.mutate(undefined)}
          >
            <CheckIcon size={16} strokeWidth={3} /> Finish workout
          </button>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-stone-200" aria-hidden="true">
        <div
          className="h-full rounded-full bg-emerald-500 transition-all"
          style={{ width: `${allSets.length ? (done / allSets.length) * 100 : 0}%` }}
        />
      </div>

      <ErrorBox error={busyError} />

      {workout.exercises.map((we) => (
        <section key={we.id} className="card p-4" aria-label={we.exercise.name}>
          <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-lg font-bold">
                <Link to={`/exercises/${we.exercise.id}`} className="hover:underline">
                  {we.exercise.name}
                </Link>
              </h2>
              <p className="text-xs text-stone-500">
                {we.repMin !== null && `${we.repMin}–${we.repMax} reps · `}rest{' '}
                {clock(we.restSeconds)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {we.suggestionReason && <SuggestionBadge reason={we.suggestionReason} />}
              <button
                type="button"
                className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                aria-label={`Remove ${we.exercise.name} from workout`}
                onClick={() => {
                  if (window.confirm(`Remove ${we.exercise.name} and its sets?`))
                    removeExercise.mutate(we.id);
                }}
              >
                <TrashIcon size={16} />
              </button>
            </div>
          </header>
          {we.suggestionNote && (
            <p className="mb-3 rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-600">
              {we.suggestionNote}
            </p>
          )}
          <div className="space-y-1">
            {we.sets.map((s, i) => (
              <SetRow
                key={s.id}
                set={s}
                index={i}
                onChange={(change) => onSetChange(we, s.id, change)}
                onRemove={we.sets.length > 1 ? () => removeSet.mutate(s.id) : undefined}
              />
            ))}
          </div>
          <button
            type="button"
            className="mt-2 inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-ember-700 hover:bg-ember-50"
            onClick={() => addSet.mutate(we.id)}
            disabled={addSet.isPending}
          >
            <PlusIcon size={16} /> Add set
          </button>
        </section>
      ))}

      {picking ? (
        <ExercisePicker
          excludeIds={workout.exercises.map((e) => e.exercise.id)}
          onPick={(e) => {
            addExercise.mutate(e.id);
            setPicking(false);
          }}
          onCancel={() => setPicking(false)}
        />
      ) : (
        <button
          type="button"
          className="btn-ghost w-full border-dashed"
          onClick={() => setPicking(true)}
        >
          <PlusIcon size={16} /> Add exercise
        </button>
      )}

      <label className="card block p-4">
        <span className="label">Notes</span>
        <textarea
          className="input min-h-20"
          value={notes}
          placeholder="How did it feel?"
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => notes !== (workout.notes ?? '') && saveNotes.mutate(notes)}
        />
      </label>

      {rest && (
        <div className="fixed inset-x-0 bottom-20 z-30 mx-auto max-w-md px-4 sm:bottom-6">
          <RestTimer
            seconds={rest.seconds}
            startedAt={rest.startedAt}
            onDone={() => setRest(null)}
          />
        </div>
      )}
    </div>
  );
}

function WorkoutSummary({ workout }: { workout: Workout }) {
  const navigate = useNavigate();
  const remove = useDeleteWorkout();
  const discarded = workout.status === 'DISCARDED';

  return (
    <div className="space-y-6">
      <div>
        <Link to="/history" className="text-sm font-semibold text-stone-500 hover:text-stone-800">
          ← History
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="page-title">{workout.name}</h1>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              discarded ? 'bg-stone-200 text-stone-700' : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {discarded ? 'Discarded' : 'Completed'}
          </span>
        </div>
        <p className="mt-1 text-sm text-stone-500">
          {longDate(workout.startedAt)} · {duration(workout.startedAt, workout.finishedAt)}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Sets" value={workout.totals.completedSets} />
        <StatTile label="Volume" value={volume(workout.totals.volumeKg)} />
        <StatTile
          label="PRs"
          value={workout.records.length}
          icon={<TrophyIcon size={18} className="text-amber-600" />}
        />
      </div>

      {workout.records.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5">
          <h2 className="flex items-center gap-2 font-bold text-amber-900">
            <TrophyIcon size={18} /> New personal records
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {workout.records.map((r) => (
              <li
                key={r.id}
                className="rounded-xl bg-white px-3 py-2 shadow-sm ring-1 ring-amber-100"
              >
                <p className="text-sm font-semibold">{r.exercise.name}</p>
                <p className="text-xs text-stone-600">
                  {RECORD_LABEL[r.type]}: <strong>{recordValue(r.type, r.value, r.reps)}</strong>{' '}
                  <span className="text-stone-400">
                    (was{' '}
                    {r.type === 'SESSION_VOLUME'
                      ? volume(r.previousValue)
                      : `${kg(r.previousValue)} kg`}
                    )
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        {workout.exercises.map((we) => (
          <article key={we.id} className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold">
                <Link to={`/exercises/${we.exercise.id}`} className="hover:underline">
                  {we.exercise.name}
                </Link>
              </h2>
              {we.suggestionReason && <SuggestionBadge reason={we.suggestionReason} />}
            </div>
            <ol className="mt-2 flex flex-wrap gap-2">
              {we.sets.map((s, i) => (
                <li key={s.id} className="rounded-lg bg-stone-100 px-2.5 py-1 text-sm tabular-nums">
                  <span className="mr-1 text-stone-400">{i + 1}</span>
                  {kg(s.weightKg)} kg × {s.reps}
                  {s.rpe !== null && <span className="ml-1 text-xs text-stone-500">@{s.rpe}</span>}
                </li>
              ))}
            </ol>
          </article>
        ))}
      </section>

      {workout.notes && (
        <section className="card p-4">
          <h2 className="label">Notes</h2>
          <p className="whitespace-pre-line text-stone-700">{workout.notes}</p>
        </section>
      )}

      <ErrorBox error={remove.error} />
      <button
        type="button"
        className="btn-danger"
        disabled={remove.isPending}
        onClick={() => {
          if (window.confirm('Delete this workout permanently? Records it set are removed too.')) {
            remove.mutate(workout.id, { onSuccess: () => navigate('/history') });
          }
        }}
      >
        Delete workout
      </button>
    </div>
  );
}
