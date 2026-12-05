import type { MuscleGroup, WeeklyVolume } from '../api/types';
import { MUSCLE_COLOR, MUSCLE_LABEL, shortDate, volume } from '../lib/format';

const ORDER: MuscleGroup[] = [
  'CHEST',
  'SHOULDERS',
  'TRICEPS',
  'BACK',
  'BICEPS',
  'QUADS',
  'HAMSTRINGS',
  'GLUTES',
  'CALVES',
  'CORE',
  'FULL_BODY',
];

/** Stacked bars of weekly training volume by muscle group, oldest week on the left. */
export function WeeklyVolumeChart({ weeks }: { weeks: WeeklyVolume[] }) {
  const width = 480;
  const height = 220;
  const pad = { top: 12, right: 8, bottom: 28, left: 8 };
  const max = Math.max(1, ...weeks.map((w) => w.volumeKg));
  const slot = (width - pad.left - pad.right) / Math.max(1, weeks.length);
  const barWidth = Math.min(44, slot * 0.62);
  const plotHeight = height - pad.top - pad.bottom;
  const used = ORDER.filter((m) => weeks.some((w) => (w.byMuscle[m] ?? 0) > 0));

  return (
    <figure>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Weekly training volume by muscle group"
      >
        <line
          x1={pad.left}
          x2={width - pad.right}
          y1={height - pad.bottom}
          y2={height - pad.bottom}
          stroke="#d6d3d1"
        />
        {weeks.map((week, i) => {
          const x = pad.left + slot * i + (slot - barWidth) / 2;
          let y = height - pad.bottom;
          return (
            <g key={week.weekStart}>
              <title>{`Week of ${shortDate(week.weekStart)}: ${volume(week.volumeKg)}, ${week.workouts} workouts`}</title>
              {ORDER.map((m) => {
                const v = week.byMuscle[m] ?? 0;
                if (!v) return null;
                const h = (v / max) * plotHeight;
                y -= h;
                return (
                  <rect
                    key={m}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(h, 0.5)}
                    fill={MUSCLE_COLOR[m]}
                  />
                );
              })}
              {week.volumeKg === 0 && (
                <rect
                  x={x}
                  y={height - pad.bottom - 2}
                  width={barWidth}
                  height={2}
                  fill="#e7e5e4"
                />
              )}
              <text
                x={x + barWidth / 2}
                y={height - 8}
                textAnchor="middle"
                className="fill-stone-500 text-[13px]"
              >
                {shortDate(week.weekStart)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
        {used.map((m) => (
          <span key={m} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: MUSCLE_COLOR[m] }} />
            {MUSCLE_LABEL[m]}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
