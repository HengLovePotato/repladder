import { useState } from 'react';
import { Link } from 'react-router';
import { useWorkouts } from '../api/hooks';
import type { WorkoutStatus } from '../api/types';
import { TrophyIcon } from '../components/icons';
import { EmptyState, ErrorBox, Spinner } from '../components/ui';
import { duration, longDate, volume } from '../lib/format';

const PAGE = 15;

export function HistoryPage() {
  const [status, setStatus] = useState<WorkoutStatus | ''>('');
  const [page, setPage] = useState(0);
  const { data, isPending, error } = useWorkouts({
    status: status || undefined,
    limit: PAGE,
    offset: page * PAGE,
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="page-title">History</h1>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-stone-500">Show</span>
          <select
            className="input w-auto"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as WorkoutStatus | '');
              setPage(0);
            }}
          >
            <option value="">Completed & in progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="DISCARDED">Discarded</option>
          </select>
        </label>
      </div>
      <ErrorBox error={error} />
      {isPending ? (
        <Spinner />
      ) : data?.items.length ? (
        <>
          <ul className="card divide-y divide-stone-100">
            {data.items.map((w) => (
              <li key={w.id}>
                <Link
                  to={`/workouts/${w.id}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 hover:bg-stone-50"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="font-semibold text-stone-900">{w.name}</span>
                      {w.status === 'IN_PROGRESS' && (
                        <span className="rounded-full bg-ember-100 px-2 py-0.5 text-[11px] font-semibold text-ember-700">
                          In progress
                        </span>
                      )}
                      {w.status === 'DISCARDED' && (
                        <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                          Discarded
                        </span>
                      )}
                    </span>
                    <span className="block text-xs text-stone-500">
                      {longDate(w.startedAt)} · {duration(w.startedAt, w.finishedAt)} ·{' '}
                      {w.exerciseCount} exercises
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-bold tabular-nums">
                      {volume(w.volumeKg)}
                    </span>
                    <span className="flex items-center justify-end gap-1 text-xs text-stone-500">
                      {w.completedSets} sets
                      {w.recordCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-amber-700">
                          · <TrophyIcon size={12} /> {w.recordCount}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav className="flex items-center justify-between text-sm" aria-label="Pagination">
              <button
                type="button"
                className="btn-ghost"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                ← Newer
              </button>
              <span className="text-stone-500">
                Page {page + 1} of {pages}
              </span>
              <button
                type="button"
                className="btn-ghost"
                disabled={page + 1 >= pages}
                onClick={() => setPage(page + 1)}
              >
                Older →
              </button>
            </nav>
          )}
        </>
      ) : (
        <EmptyState title="No workouts here yet">
          Start a routine from the Today page to log your first session.
        </EmptyState>
      )}
    </div>
  );
}
