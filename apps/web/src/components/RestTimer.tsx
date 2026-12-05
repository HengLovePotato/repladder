import { useEffect, useState } from 'react';
import { clock } from '../lib/format';
import { TimerIcon } from './icons';

/**
 * Counts down the rest period after a set is ticked off. `startedAt` changes
 * every time a new set is completed, which restarts the countdown.
 */
export function RestTimer({
  seconds,
  startedAt,
  onDone,
}: {
  seconds: number;
  startedAt: number;
  onDone: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [startedAt]);

  const remaining = Math.max(0, seconds - (now - startedAt) / 1000);
  const finished = remaining <= 0;

  return (
    <div
      role="timer"
      aria-live="polite"
      className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-white shadow-lg ${
        finished ? 'bg-emerald-600' : 'bg-ink'
      }`}
    >
      <span className="inline-flex items-center gap-2 text-sm font-semibold">
        <TimerIcon size={18} />
        {finished ? 'Rest done — next set!' : 'Rest'}
      </span>
      <span className="font-mono text-xl font-bold tabular-nums">{clock(remaining)}</span>
      <button
        type="button"
        onClick={onDone}
        className="rounded-lg bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25"
      >
        {finished ? 'Close' : 'Skip'}
      </button>
    </div>
  );
}
