import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useRoutine, useSaveRoutine } from '../api/hooks';
import { ExercisePicker } from '../components/ExercisePicker';
import { PlusIcon, TrashIcon } from '../components/icons';
import { ErrorBox, Spinner } from '../components/ui';
import {
  draftFromRoutine,
  newSlot,
  validateRoutine,
  type RoutineDraft,
  type SlotDraft,
} from '../lib/routineDraft';

export function RoutineEditorPage() {
  const { id } = useParams();
  const existing = useRoutine(id);
  if (id && existing.isPending) return <Spinner />;
  if (id && existing.error) return <ErrorBox error={existing.error} />;
  return (
    <RoutineForm
      key={existing.data?.id ?? 'new'}
      routineId={id}
      initial={existing.data ? draftFromRoutine(existing.data) : { name: '', notes: '', slots: [] }}
    />
  );
}

export function RoutineForm({ routineId, initial }: { routineId?: string; initial: RoutineDraft }) {
  const navigate = useNavigate();
  const save = useSaveRoutine(routineId);
  const [draft, setDraft] = useState<RoutineDraft>(initial);
  const [picking, setPicking] = useState(initial.slots.length === 0);
  const [errors, setErrors] = useState<string[]>([]);

  const updateSlot = (key: string, patch: Partial<SlotDraft>) =>
    setDraft((d) => ({
      ...d,
      slots: d.slots.map((s) => (s.key === key ? { ...s, ...patch } : s)),
    }));

  const move = (index: number, delta: number) =>
    setDraft((d) => {
      const slots = [...d.slots];
      const [item] = slots.splice(index, 1);
      slots.splice(index + delta, 0, item);
      return { ...d, slots };
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateRoutine(draft);
    if (!result.ok) return setErrors(result.errors);
    setErrors([]);
    save.mutate(result.value, { onSuccess: (r) => navigate(`/routines/${r.id}`) });
  };

  const numberField = (s: SlotDraft, field: keyof SlotDraft, label: string, suffix?: string) => (
    <label className="block">
      <span className="label">{label}</span>
      <span className="relative block">
        <input
          className="input pr-8"
          inputMode="decimal"
          aria-label={`${s.exercise.name} ${label}`}
          value={s[field] as string}
          onChange={(e) => updateSlot(s.key, { [field]: e.target.value })}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-400">
            {suffix}
          </span>
        )}
      </span>
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <div>
        <Link
          to={routineId ? `/routines/${routineId}` : '/routines'}
          className="text-sm font-semibold text-stone-500 hover:text-stone-800"
        >
          ← Back
        </Link>
        <h1 className="page-title mt-1">{routineId ? 'Edit routine' : 'New routine'}</h1>
      </div>

      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <ul className="list-inside list-disc space-y-0.5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
      <ErrorBox error={save.error} />

      <div className="card grid gap-4 p-5 sm:grid-cols-2">
        <label className="block">
          <span className="label">Name</span>
          <input
            className="input"
            value={draft.name}
            placeholder="e.g. Push day"
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </label>
        <label className="block">
          <span className="label">Notes (optional)</span>
          <input
            className="input"
            value={draft.notes}
            placeholder="Cues, warm-up, anything"
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
          />
        </label>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Exercises</h2>
        <p className="text-sm text-stone-500">
          Work within the rep range at one weight. Once every set reaches the top of the range, the
          next session adds the increment.
        </p>
        {draft.slots.map((s, i) => (
          <div key={s.key} className="card p-4" data-testid="slot">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-semibold">
                <span className="mr-2 text-stone-400">{i + 1}.</span>
                {s.exercise.name}
              </h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="rounded-lg px-2 py-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  aria-label={`Move ${s.exercise.name} up`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="rounded-lg px-2 py-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                  disabled={i === draft.slots.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label={`Move ${s.exercise.name} down`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                  onClick={() =>
                    setDraft((d) => ({ ...d, slots: d.slots.filter((x) => x.key !== s.key) }))
                  }
                  aria-label={`Remove ${s.exercise.name}`}
                >
                  <TrashIcon size={16} />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
              {numberField(s, 'targetSets', 'Sets')}
              {numberField(s, 'repMin', 'Min reps')}
              {numberField(s, 'repMax', 'Max reps')}
              {numberField(s, 'startWeightKg', 'Start', 'kg')}
              {numberField(s, 'incrementKg', 'Increment', 'kg')}
              {numberField(s, 'restSeconds', 'Rest', 's')}
            </div>
          </div>
        ))}

        {picking ? (
          <ExercisePicker
            excludeIds={draft.slots.map((s) => s.exercise.id)}
            onPick={(e) => {
              setDraft((d) => ({ ...d, slots: [...d.slots, newSlot(e)] }));
              setPicking(false);
            }}
            onCancel={draft.slots.length ? () => setPicking(false) : undefined}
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
      </section>

      <div className="flex justify-end gap-2">
        <Link to={routineId ? `/routines/${routineId}` : '/routines'} className="btn-ghost">
          Cancel
        </Link>
        <button type="submit" className="btn-primary" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save routine'}
        </button>
      </div>
    </form>
  );
}
