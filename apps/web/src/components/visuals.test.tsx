import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LineChart } from './LineChart';
import { ProgressRing } from './ProgressRing';
import { RestTimer } from './RestTimer';
import { SuggestionBadge } from './SuggestionBadge';
import { WeeklyVolumeChart } from './WeeklyVolumeChart';

describe('<ProgressRing>', () => {
  it('announces progress towards the weekly goal', () => {
    render(<ProgressRing value={2} goal={3} />);
    expect(screen.getByRole('img', { name: '2 of 3 workouts this week' })).toBeInTheDocument();
    expect(screen.getByText('2/3')).toBeInTheDocument();
  });
});

describe('<SuggestionBadge>', () => {
  it.each([
    ['INCREASE', 'Add weight'],
    ['DELOAD', 'Deload'],
    ['HOLD', 'Repeat'],
  ] as const)('labels %s as "%s"', (reason, label) => {
    render(<SuggestionBadge reason={reason} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});

describe('<WeeklyVolumeChart>', () => {
  it('draws one stacked segment per trained muscle and a legend for them only', () => {
    const { container } = render(
      <WeeklyVolumeChart
        weeks={[
          {
            weekStart: '2026-11-23',
            workouts: 2,
            volumeKg: 3000,
            byMuscle: { CHEST: 1000, BACK: 2000 },
          },
          { weekStart: '2026-11-30', workouts: 1, volumeKg: 1500, byMuscle: { QUADS: 1500 } },
          { weekStart: '2026-12-07', workouts: 0, volumeKg: 0, byMuscle: {} },
        ]}
      />,
    );
    expect(container.querySelectorAll('rect')).toHaveLength(4); // 3 segments + 1 empty-week marker
    expect(screen.getByText('Chest')).toBeInTheDocument();
    expect(screen.getByText('Quads')).toBeInTheDocument();
    expect(screen.queryByText('Calves')).not.toBeInTheDocument();
  });
});

describe('<LineChart>', () => {
  it('shows an empty message without data', () => {
    render(<LineChart label="e1RM" points={[]} />);
    expect(screen.getByText('No sessions logged yet.')).toBeInTheDocument();
  });

  it('plots one point per session', () => {
    const { container } = render(
      <LineChart
        label="e1RM"
        points={[
          { date: '2026-11-01', value: 100 },
          { date: '2026-11-08', value: 104 },
          { date: '2026-11-15', value: 107.5 },
        ]}
      />,
    );
    expect(container.querySelectorAll('circle')).toHaveLength(3);
    expect(screen.getByRole('img', { name: 'e1RM' })).toBeInTheDocument();
  });
});

describe('<RestTimer>', () => {
  afterEach(() => vi.useRealTimers());

  it('counts down and then tells you to lift', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const start = Date.now();
    const onDone = vi.fn();
    render(<RestTimer seconds={90} startedAt={start} onDone={onDone} />);
    expect(screen.getByRole('timer')).toHaveTextContent('1:30');

    await act(async () => {
      vi.advanceTimersByTime(31_000);
    });
    expect(screen.getByRole('timer')).toHaveTextContent('0:59');

    await act(async () => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByText('Rest done — next set!')).toBeInTheDocument();

    vi.useRealTimers();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onDone).toHaveBeenCalled();
  });
});
