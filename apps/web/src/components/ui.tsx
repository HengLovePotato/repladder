import type { ReactNode } from 'react';
import { ApiError } from '../api/client';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#1c1917" />
        <g stroke="#f97316" strokeWidth="6" strokeLinecap="round">
          <path d="M20 12v40M44 12v40" />
        </g>
        <g stroke="#fafaf9" strokeWidth="5" strokeLinecap="round">
          <path d="M20 44h24M20 32h24M20 20h24" />
        </g>
      </svg>
      {!compact && <span className="text-lg font-extrabold tracking-tight">RepLadder</span>}
    </span>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-stone-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-stone-300 border-t-ember-600" />
      <span className="text-sm">{label}…</span>
    </div>
  );
}

export function ErrorBox({ error, className = '' }: { error: unknown; className?: string }) {
  if (!error) return null;
  const message =
    error instanceof ApiError || error instanceof Error ? error.message : 'Something went wrong';
  return (
    <div
      role="alert"
      className={`rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 ${className}`}
    >
      {message}
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-10 text-center">
      <p className="font-semibold text-stone-800">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-sm text-sm text-stone-500">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="card p-3 sm:p-4">
      <div className="flex items-center justify-between gap-1 text-stone-500">
        <span className="truncate text-[11px] font-semibold uppercase tracking-wide sm:text-xs">
          {label}
        </span>
        {icon}
      </div>
      <div className="mt-2 text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
        {value}
      </div>
      {hint && <div className="mt-0.5 text-xs text-stone-500">{hint}</div>}
    </div>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <h2 className="text-lg font-bold tracking-tight text-stone-900">{title}</h2>
      {action}
    </div>
  );
}
