import { ValueTransformer } from 'typeorm';

/**
 * PostgreSQL `numeric` columns arrive from `pg` as strings to avoid precision loss.
 * Weights in this app have at most two decimals, so a JS number is safe.
 */
export const numericTransformer: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) => (value === null || value === undefined ? null : Number(value)),
};

/** Rounds to two decimals, avoiding binary float artefacts such as 62.50000000001. */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
