import { kg, shortDate } from '../lib/format';

export interface LinePoint {
  date: string;
  value: number;
}

/** Simple responsive line chart with a min/max axis and dots for each session. */
export function LineChart({
  points,
  label,
  unit = 'kg',
}: {
  points: LinePoint[];
  label: string;
  unit?: string;
}) {
  const width = 480;
  const height = 220;
  const pad = { top: 16, right: 16, bottom: 28, left: 44 };

  if (points.length === 0) {
    return <p className="py-8 text-center text-sm text-stone-500">No sessions logged yet.</p>;
  }

  const values = points.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = Math.max(rawMax - rawMin, rawMax * 0.1, 1);
  const min = Math.max(0, rawMin - spread * 0.15);
  const max = rawMax + spread * 0.15;

  const x = (i: number) =>
    pad.left +
    (points.length === 1 ? 0.5 : i / (points.length - 1)) * (width - pad.left - pad.right);
  const y = (v: number) =>
    pad.top + (1 - (v - min) / (max - min)) * (height - pad.top - pad.bottom);
  const path = points
    .map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`)
    .join(' ');
  const ticks = [min, (min + max) / 2, max];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={label}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="#e7e5e4" />
          <text
            x={pad.left - 8}
            y={y(t)}
            textAnchor="end"
            dominantBaseline="central"
            className="fill-stone-500 text-[13px]"
          >
            {kg(Math.round(t))}
          </text>
        </g>
      ))}
      <path d={path} fill="none" stroke="#ea580c" strokeWidth={2.5} strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle
          key={`${p.date}-${i}`}
          cx={x(i)}
          cy={y(p.value)}
          r={3.5}
          fill="#fff"
          stroke="#ea580c"
          strokeWidth={2}
        >
          <title>{`${shortDate(p.date)}: ${kg(p.value)} ${unit}`}</title>
        </circle>
      ))}
      <text x={pad.left} y={height - 8} className="fill-stone-500 text-[13px]">
        {shortDate(points[0].date)}
      </text>
      <text
        x={width - pad.right}
        y={height - 8}
        textAnchor="end"
        className="fill-stone-500 text-[13px]"
      >
        {shortDate(points[points.length - 1].date)}
      </text>
    </svg>
  );
}
