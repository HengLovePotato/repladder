import { Link, useNavigate, useParams } from 'react-router';
import {
  useDeleteRoutine,
  useNextSession,
  useRoutine,
  useRoutines,
  useStartWorkout,
  useActiveWorkout,
} from '../api/hooks';
import { PlayIcon, PlusIcon } from '../components/icons';
import { SuggestionBadge } from '../components/SuggestionBadge';
import { EmptyState, ErrorBox, Spinner } from '../components/ui';
import { kg, relativeDays } from '../lib/format';

export function RoutinesPage() {
  const { data, isPending, error } = useRoutines();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="page-title">Routines</h1>
        <Link to="/routines/new" className="btn-primary">
          <PlusIcon size={16} /> New routine
        </Link>
      </div>
      <ErrorBox error={error} />
      {isPending ? (
        <Spinner />
      ) : data?.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.map((r) => (
            <li key={r.id}>
              <Link
                to={`/routines/${r.id}`}
                className="card block p-5 transition-shadow hover:shadow-md"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-lg font-bold">{r.name}</h2>
                  <span className="text-xs text-stone-500">
                    {r.lastPerformedAt ? relativeDays(r.lastPerformedAt) : 'never done'}
                  </span>
                </div>
                {r.notes && <p className="mt-1 text-sm text-stone-600">{r.notes}</p>}
                <ul className="mt-3 space-y-1 text-sm">
                  {r.exercises.map((e) => (
                    <li key={e.id} className="flex justify-between gap-3">
                      <span className="text-stone-800">{e.exercise.name}</span>
                      <span className="text-stone-500">
                        {e.targetSets} × {e.repMin}–{e.repMax}
                      </span>
                    </li>
                  ))}
                </ul>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No routines yet"
          action={
            <Link to="/routines/new" className="btn-primary">
              Create a routine
            </Link>
          }
        >
          Group exercises into a template, set a rep range and an increment, and RepLadder will plan
          each session.
        </EmptyState>
      )}
    </div>
  );
}

export function RoutineDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const routine = useRoutine(id);
  const next = useNextSession(id);
  const start = useStartWorkout();
  const remove = useDeleteRoutine();
  const active = useActiveWorkout();

  if (routine.isPending) return <Spinner />;
  if (routine.error) return <ErrorBox error={routine.error} />;
  const r = routine.data;
  const hasActive = !!active.data?.workout;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/routines"
            className="text-sm font-semibold text-stone-500 hover:text-stone-800"
          >
            ← Routines
          </Link>
          <h1 className="page-title mt-1">{r.name}</h1>
          {r.notes && <p className="mt-1 max-w-prose text-stone-600">{r.notes}</p>}
        </div>
        <div className="flex gap-2">
          <Link to={`/routines/${r.id}/edit`} className="btn-ghost">
            Edit
          </Link>
          <button
            type="button"
            className="btn-primary"
            disabled={start.isPending || hasActive}
            title={hasActive ? 'Finish your current workout first' : undefined}
            onClick={() =>
              start.mutate({ routineId: r.id }, { onSuccess: (w) => navigate(`/workouts/${w.id}`) })
            }
          >
            <PlayIcon size={16} /> Start workout
          </button>
        </div>
      </div>
      <ErrorBox error={start.error ?? remove.error} />

      <section className="card overflow-hidden">
        <div className="border-b border-stone-100 px-5 py-4">
          <h2 className="font-bold">Next session plan</h2>
          <p className="text-sm text-stone-500">
            Calculated from your last two sessions of each exercise.
          </p>
        </div>
        {next.isPending ? (
          <Spinner />
        ) : next.error ? (
          <ErrorBox error={next.error} className="m-4" />
        ) : (
          <ul className="divide-y divide-stone-100">
            {next.data.exercises.map((e) => (
              <li
                key={e.routineExerciseId}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div className="min-w-0">
                  <Link
                    to={`/exercises/${e.exercise.id}`}
                    className="font-semibold hover:underline"
                  >
                    {e.exercise.name}
                  </Link>
                  <p className="text-sm text-stone-500">{e.suggestion.note}</p>
                </div>
                <div className="flex items-center gap-3">
                  <SuggestionBadge reason={e.suggestion.reason} />
                  <span className="whitespace-nowrap text-lg font-extrabold tabular-nums">
                    {e.targetSets} × {e.suggestion.reps} @ {kg(e.suggestion.weightKg)} kg
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">Progression rules</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="py-2 pr-4">Exercise</th>
                <th className="py-2 pr-4">Sets</th>
                <th className="py-2 pr-4">Rep range</th>
                <th className="py-2 pr-4">Increment</th>
                <th className="py-2">Rest</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {r.exercises.map((e) => (
                <tr key={e.id}>
                  <td className="py-2 pr-4 font-medium">{e.exercise.name}</td>
                  <td className="py-2 pr-4">{e.targetSets}</td>
                  <td className="py-2 pr-4">
                    {e.repMin}–{e.repMax}
                  </td>
                  <td className="py-2 pr-4">+{kg(e.incrementKg)} kg</td>
                  <td className="py-2">{e.restSeconds}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <button
        type="button"
        className="btn-danger"
        disabled={remove.isPending}
        onClick={() => {
          if (window.confirm(`Delete “${r.name}”? Past workouts are kept.`)) {
            remove.mutate(r.id, { onSuccess: () => navigate('/routines') });
          }
        }}
      >
        Delete routine
      </button>
    </div>
  );
}
