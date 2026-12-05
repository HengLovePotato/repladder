import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { WorkoutSet } from '../api/types';
import { SetRow } from './SetRow';

const baseSet: WorkoutSet = {
  id: 's1',
  setNumber: 1,
  targetReps: 8,
  targetWeightKg: 60,
  weightKg: 60,
  reps: 8,
  rpe: null,
  completed: false,
  completedAt: null,
};

describe('<SetRow>', () => {
  it('shows the target and pre-filled values', () => {
    render(<SetRow set={baseSet} index={0} onChange={vi.fn()} />);
    expect(screen.getByText('60 × 8')).toBeInTheDocument();
    expect(screen.getByLabelText('Weight for set 1 (kg)')).toHaveValue('60');
    expect(screen.getByLabelText('Reps for set 1')).toHaveValue('8');
  });

  it('completes the set with the values currently typed', async () => {
    const onChange = vi.fn();
    render(<SetRow set={baseSet} index={0} onChange={onChange} />);
    const reps = screen.getByLabelText('Reps for set 1');
    await userEvent.clear(reps);
    await userEvent.type(reps, '10');
    onChange.mockClear(); // ignore the blur commit
    await userEvent.click(screen.getByRole('button', { name: 'Complete set 1' }));
    expect(onChange).toHaveBeenLastCalledWith({ weightKg: 60, reps: 10, completed: true });
  });

  it('commits edits on blur, but only what changed', async () => {
    const onChange = vi.fn();
    render(<SetRow set={baseSet} index={0} onChange={onChange} />);
    const weight = screen.getByLabelText('Weight for set 1 (kg)');
    await userEvent.clear(weight);
    await userEvent.type(weight, '62,5');
    await userEvent.tab();
    expect(onChange).toHaveBeenCalledWith({ weightKg: 62.5 });
  });

  it('cannot be completed without reps', async () => {
    render(<SetRow set={{ ...baseSet, reps: null }} index={0} onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Complete set 1' })).toBeDisabled();
  });

  it('undoes a completed set', async () => {
    const onChange = vi.fn();
    render(<SetRow set={{ ...baseSet, completed: true }} index={2} onChange={onChange} />);
    const button = screen.getByRole('button', { name: 'Undo set 3' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(button);
    expect(onChange).toHaveBeenCalledWith({ completed: false });
  });

  it('shows a tick immediately, before the server answers', async () => {
    const onChange = vi.fn();
    render(<SetRow set={baseSet} index={0} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Complete set 1' }));
    expect(screen.getByRole('button', { name: 'Undo set 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('keeps what the lifter is typing when the server sends an unrelated update', async () => {
    const { rerender } = render(<SetRow set={baseSet} index={0} onChange={vi.fn()} />);
    const reps = screen.getByLabelText('Reps for set 1');
    await userEvent.clear(reps);
    await userEvent.type(reps, '9');
    // e.g. a response for another set re-creates this set object with the same values
    rerender(<SetRow set={{ ...baseSet }} index={0} onChange={vi.fn()} />);
    expect(reps).toHaveValue('9');
    // a real change from the server is adopted
    rerender(<SetRow set={{ ...baseSet, reps: 7 }} index={0} onChange={vi.fn()} />);
    expect(reps).toHaveValue('7');
  });
});
