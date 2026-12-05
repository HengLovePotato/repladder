import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import {
  useCreateExercise,
  useDeleteExercise,
  useExerciseProgress,
  useExercises,
} from '../api/hooks';
import type { Equipment, MuscleGroup } from '../api/types';
import { PlusIcon } from '../components/icons';
import { LineChart } from '../components/LineChart';
import { EmptyState, ErrorBox, Spinner, StatTile } from '../components/ui';
import { EQUIPMENT_LABEL, kg, MUSCLE_LABEL, shortDate, volume } from '../lib/format';

const MUSCLES = Object.keys(MUSCLE_LABEL) as MuscleGroup[];
const EQUIPMENT = Object.keys(EQUIPMENT_LABEL) as Equipment[];

function NewExerciseForm({ onDone }: { onDone: () => void }) {
  const create = useCreateExercise();
  const [name, setName] = useState('');
  const [muscleGroup, setMuscle] = useState<MuscleGroup>('CHEST');
  const [equipment, setEquipment] = useState<Equipment>('BARBELL');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    create.mutate({ name: name.trim(), muscleGroup, equipment }, { onSuccess: onDone });
  };

  return (
    <form
      onSubmit={submit}
      className="card grid gap-3 p-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end"
    >
      <label>
        <span className="label">Name</span>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Landmine Press"
        />
      </label>
      <label>
        <span className="label">Muscle</span>
        <select
          className="input"
          value={muscleGroup}
          onChange={(e) => setMuscle(e.target.value as MuscleGroup)}
        >
          {MUSCLES.map((m) => (
            <option key={m} value={m}>
              {MUSCLE_LABEL[m]}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="label">Equipment</span>
        <select
          className="input"
          value={equipment}
          onChange={(e) => setEquipment(e.target.value as Equipment)}
        >
          {EQUIPMENT.map((m) => (
            <option key={m} value={m}>
              {EQUIPMENT_LABEL[m]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="btn-primary"
        disabled={create.isPending || name.trim().length < 2}
      >
        Add
      </button>
      <ErrorBox error={create.error} className="sm:col-span-4" />
    </form>
  );
}

export function ExercisesPage() {
  const [search, setSearch] = useState('');
  const [muscleGroup, setMuscle] = useState<MuscleGroup | ''>('');
  const [adding, setAdding] = useState(false);
  const { data, isPending, error } = useExercises({
    search: search.trim() || undefined,
    muscleGroup,
  });
  const remove = useDeleteExercise();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="page-title">Exercises</h1>
        <button type="button" className="btn-primary" onClick={() => setAdding((v) => !v)}>
          <PlusIcon size={16} /> Custom exercise
        </button>
      </div>
      {adding && <NewExerciseForm onDone={() => setAdding(false)} />}

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          className="input"
          placeholder="Search…"
          aria-label="Search exercises"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input sm:w-56"
          aria-label="Filter by muscle"
          value={muscleGroup}
          onChange={(e) => setMuscle(e.target.value as MuscleGroup | '')}
        >
          <option value="">All muscles</option>
          {MUSCLES.map((m) => (
            <option key={m} value={m}>
              {MUSCLE_LABEL[m]}
            </option>
          ))}
        </select>
      </div>
      <ErrorBox error={error ?? remove.error} />

      {isPending ? (
        <Spinner />
      ) : data?.length ? (
        <ul className="card divide-y divide-stone-100">
          {data.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <Link to={`/exercises/${e.id}`} className="min-w-0 flex-1 hover:underline">
                <span className="font-semibold text-stone-900">{e.name}</span>
                <span className="block text-xs text-stone-500">
                  {MUSCLE_LABEL[e.muscleGroup]} · {EQUIPMENT_LABEL[e.equipment]}
                </span>
              </Link>
              {e.custom && (
                <span className="flex items-center gap-2">
                  <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-700">
                    Custom
                  </span>
                  <button
                    type="button"
                    className="text-xs font-semibold text-stone-500 hover:text-red-600"
                    onClick={() => window.confirm(`Delete ${e.name}?`) && remove.mutate(e.id)}
                  >
                    Delete
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No exercises match">
          Try a different search or add a custom exercise.
        </EmptyState>
      )}
    </div>
  );
}

export function ExerciseDetailPage() {
  const { id = '' } = useParams();
  const { data, isPending, error } = useExerciseProgress(id);
  const [metric, setMetric] = useState<'bestE1rmKg' | 'topWeightKg' | 'volumeKg'>('bestE1rmKg');

  if (isPending) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  const { exercise, bests, sessions } = data;
  const labels = { bestE1rmKg: 'Estimated 1RM', topWeightKg: 'Top set weight', volumeKg: 'Volume' };

  return (
    <div className="space-y-6">
      <div>
        <Link to="/exercises" className="text-sm font-semibold text-stone-500 hover:text-stone-800">
          ← Exercises
        </Link>
        <h1 className="page-title mt-1">{exercise.name}</h1>
        <p className="text-sm text-stone-500">
          {MUSCLE_LABEL[exercise.muscleGroup]} · {EQUIPMENT_LABEL[exercise.equipment]}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatTile
          label="Heaviest"
          value={bests.maxWeightKg !== null ? `${kg(bests.maxWeightKg)} kg` : '–'}
        />
        <StatTile
          label="Est. 1RM"
          value={bests.bestE1rmKg !== null ? `${kg(bests.bestE1rmKg)} kg` : '–'}
        />
        <StatTile
          label="Best session"
          value={bests.bestSessionVolumeKg !== null ? volume(bests.bestSessionVolumeKg) : '–'}
        />
      </div>

      <section className="card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">{labels[metric]}</h2>
          <div
            className="inline-flex rounded-xl bg-stone-100 p-1 text-sm"
            role="group"
            aria-label="Chart metric"
          >
            {(Object.keys(labels) as Array<keyof typeof labels>).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={metric === m}
                onClick={() => setMetric(m)}
                className={`rounded-lg px-3 py-1 font-semibold ${metric === m ? 'bg-white shadow-sm' : 'text-stone-500'}`}
              >
                {labels[m]}
              </button>
            ))}
          </div>
        </div>
        <LineChart
          label={`${labels[metric]} per session`}
          points={sessions.map((s) => ({ date: s.date, value: s[metric] }))}
        />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Sessions</h2>
        {sessions.length ? (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2">Top set</th>
                  <th className="px-4 py-2">Est. 1RM</th>
                  <th className="px-4 py-2">Sets</th>
                  <th className="px-4 py-2">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {[...sessions].reverse().map((s) => (
                  <tr key={s.workoutId}>
                    <td className="px-4 py-2">
                      <Link to={`/workouts/${s.workoutId}`} className="font-medium hover:underline">
                        {shortDate(s.date)}
                      </Link>
                    </td>
                    <td className="px-4 py-2 tabular-nums">
                      {kg(s.topWeightKg)} kg × {s.topReps}
                    </td>
                    <td className="px-4 py-2 tabular-nums">
                      {s.bestE1rmKg ? `${kg(s.bestE1rmKg)} kg` : '–'}
                    </td>
                    <td className="px-4 py-2">{s.sets}</td>
                    <td className="px-4 py-2 tabular-nums">{volume(s.volumeKg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Not trained yet">
            Complete a workout with this exercise to see progress.
          </EmptyState>
        )}
      </section>
    </div>
  );
}
