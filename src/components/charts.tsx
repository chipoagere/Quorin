import type { TrendBucket, CountRow } from "@/lib/reports/trends";

// Pure-SVG charts (server-rendered, print-friendly). Colors come from theme tokens
// via currentColor so they stay on-brand in light/dark and on paper.

export function TrendArea({ series }: { series: TrendBucket[] }) {
  const W = 820;
  const H = 260;
  const pad = { l: 34, r: 14, t: 16, b: 26 };
  const n = series.length;
  const max = Math.max(1, ...series.map((s) => Math.max(s.violation, s.warning)));
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const x = (i: number) => pad.l + (n <= 1 ? innerW / 2 : (i * innerW) / (n - 1));
  const y = (v: number) => pad.t + innerH - (v / max) * innerH;

  const path = (key: "violation" | "warning") =>
    series.map((s, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(s[key]).toFixed(1)}`).join(" ");
  const area = (key: "violation" | "warning") =>
    `${path(key)} L${x(n - 1).toFixed(1)} ${(pad.t + innerH).toFixed(1)} L${x(0).toFixed(1)} ${(pad.t + innerH).toFixed(1)} Z`;

  const ticks = [0, Math.round(max / 2), max];
  const xLabelIdx = n <= 1 ? [0] : [0, Math.floor((n - 1) / 2), n - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Violations and warnings over time">
      {/* gridlines + y labels */}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="text-border" stroke="currentColor" strokeWidth="1" />
          <text x={pad.l - 6} y={y(t) + 3} textAnchor="end" className="fill-muted text-[10px]">
            {t}
          </text>
        </g>
      ))}
      {/* warning area + line */}
      <g className="text-warning">
        <path d={area("warning")} fill="currentColor" opacity="0.12" />
        <path d={path("warning")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </g>
      {/* violation area + line */}
      <g className="text-danger">
        <path d={area("violation")} fill="currentColor" opacity="0.14" />
        <path d={path("violation")} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinejoin="round" />
      </g>
      {/* x labels */}
      {xLabelIdx.map((i) => (
        <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-muted text-[10px]">
          {series[i]?.label}
        </text>
      ))}
    </svg>
  );
}

export function BarRows({ rows, emptyLabel = "No data in this period." }: { rows: CountRow[]; emptyLabel?: string }) {
  if (rows.length === 0) return <p className="py-4 text-sm text-muted">{emptyLabel}</p>;
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => {
        const vw = max === 0 ? 0 : (r.violation / max) * 100;
        const ww = max === 0 ? 0 : (r.warning / max) * 100;
        const okw = max === 0 ? 0 : ((r.total - r.violation - r.warning) / max) * 100;
        return (
          <li key={r.key}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-medium text-fg">{r.key}</span>
              <span className="shrink-0 tabular-nums text-xs text-muted">
                {r.violation} violation{r.violation === 1 ? "" : "s"} · {r.warning} warning{r.warning === 1 ? "" : "s"} ·{" "}
                {r.total} checks
              </span>
            </div>
            <div className="mt-1 flex h-2.5 w-full overflow-hidden bg-surface-2">
              <span className="h-full bg-danger" style={{ width: `${vw}%` }} />
              <span className="h-full bg-warning" style={{ width: `${ww}%` }} />
              <span className="h-full bg-success/50" style={{ width: `${okw}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ChartLegend() {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 bg-danger" /> Violations
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 bg-warning" /> Warnings
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 bg-success/50" /> Compliant
      </span>
    </div>
  );
}
