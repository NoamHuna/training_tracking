// Simple charts drawn as SVG on the server (no chart library). Time runs from
// left to right, as in charts everywhere, also on a right-to-left page.

const WIDTH = 340;
const PAD = { start: 8, end: 40, top: 22, bottom: 24 }; // the y labels stand on the right

// Up to two decimals, with thousands separators.
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** About four round values that cover min..max, such as 35, 40, 45, 50. */
function niceTicks(min: number, max: number): number[] {
  if (min === max) {
    min = Math.max(0, min - 1);
    max = max + 1;
  }
  const rough = (max - min) / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? 10 * power;
  const ticks: number[] = [];
  for (let v = Math.floor(min / step) * step; v <= max + step * 0.001; v += step) ticks.push(Math.round(v * 100) / 100);
  if (ticks.at(-1)! < max) ticks.push(ticks.at(-1)! + step);
  return ticks;
}

type Point = { label: string; value: number; title: string };

/** Which x labels to show: all of them, or every other one when there are many. */
const showLabel = (i: number, count: number) => count <= 7 || (count - 1 - i) % 2 === 0;

/** A line with a dot for each workout, and the last value written next to it. */
export function LineChart({ points, unit }: { points: Point[]; unit: string }) {
  const height = 190;
  const ticks = niceTicks(Math.min(...points.map((p) => p.value)), Math.max(...points.map((p) => p.value)));
  const lo = ticks[0];
  const hi = ticks.at(-1)!;
  const plotWidth = WIDTH - PAD.start - PAD.end;
  const x = (i: number) => PAD.start + (points.length === 1 ? plotWidth / 2 : (i * plotWidth) / (points.length - 1));
  const y = (v: number) => PAD.top + ((hi - v) / (hi - lo || 1)) * (height - PAD.top - PAD.bottom);
  const last = points.at(-1)!;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      className="w-full"
      style={{ direction: "ltr" }}
      role="img"
      aria-label={`${num(last.value)} ${unit}`}
    >
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.start} x2={WIDTH - PAD.end} y1={y(t)} y2={y(t)} stroke="#e5e7eb" />
          <text x={WIDTH - PAD.end + 6} y={y(t) + 4} fontSize="11" fill="#6b7280">
            {num(t)}
          </text>
        </g>
      ))}
      <polyline
        points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")}
        fill="none"
        stroke="#2563eb"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r="4.5" fill="#2563eb" stroke="#fff" strokeWidth="2">
            <title>{p.title}</title>
          </circle>
          {showLabel(i, points.length) && (
            <text x={x(i)} y={height - 6} fontSize="11" fill="#6b7280" textAnchor="middle">
              {p.label}
            </text>
          )}
        </g>
      ))}
      <text
        x={x(points.length - 1)}
        y={y(last.value) - 10}
        fontSize="12"
        fontWeight="700"
        fill="#1e3a8a"
        textAnchor={points.length === 1 ? "middle" : "end"}
      >
        {num(last.value)}
      </text>
    </svg>
  );
}

/** A bar for each workout, with its value above it. */
export function BarChart({ points }: { points: Point[] }) {
  const height = 140;
  const max = Math.max(...points.map((p) => p.value), 1);
  const slot = (WIDTH - 2 * PAD.start) / points.length;
  const barWidth = Math.min(36, slot * 0.6);
  const plotHeight = height - PAD.top - PAD.bottom;
  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} className="w-full" style={{ direction: "ltr" }} role="img" aria-label="נפח">
      <line x1={PAD.start} x2={WIDTH - PAD.start} y1={height - PAD.bottom} y2={height - PAD.bottom} stroke="#e5e7eb" />
      {points.map((p, i) => {
        const h = Math.max(2, (p.value / max) * plotHeight);
        const cx = PAD.start + slot * i + slot / 2;
        return (
          <g key={i}>
            <rect x={cx - barWidth / 2} y={height - PAD.bottom - h} width={barWidth} height={h} rx="4" fill="#2563eb">
              <title>{p.title}</title>
            </rect>
            {showLabel(i, points.length) && (
              <>
                <text x={cx} y={height - PAD.bottom - h - 5} fontSize="10" fill="#374151" textAnchor="middle">
                  {num(p.value)}
                </text>
                <text x={cx} y={height - 6} fontSize="11" fill="#6b7280" textAnchor="middle">
                  {p.label}
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
