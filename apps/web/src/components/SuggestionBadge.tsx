import type { SuggestionReason } from '../api/types';
import { REASON_LABEL } from '../lib/format';
import { ArrowDownIcon, ArrowUpIcon, PlayIcon, PlusIcon, RepeatIcon } from './icons';

const STYLE: Record<SuggestionReason, string> = {
  INCREASE: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  ADD_REPS: 'bg-sky-50 text-sky-800 ring-sky-200',
  HOLD: 'bg-amber-50 text-amber-800 ring-amber-200',
  DELOAD: 'bg-rose-50 text-rose-800 ring-rose-200',
  FIRST_SESSION: 'bg-stone-100 text-stone-700 ring-stone-200',
};

const ICON: Record<SuggestionReason, typeof ArrowUpIcon> = {
  INCREASE: ArrowUpIcon,
  ADD_REPS: PlusIcon,
  HOLD: RepeatIcon,
  DELOAD: ArrowDownIcon,
  FIRST_SESSION: PlayIcon,
};

/** Colour-coded label for why a weight/rep target was suggested. */
export function SuggestionBadge({ reason }: { reason: SuggestionReason }) {
  const Icon = ICON[reason];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${STYLE[reason]}`}
    >
      <Icon size={12} strokeWidth={2.5} />
      {REASON_LABEL[reason]}
    </span>
  );
}
