"use client";

import { useEffect, useRef, useState } from "react";
import { bucketLabel, count } from "@/lib/format";
import { cx } from "./ui";

export interface Series { key: string; name: string; color: string }
type Row = { bucket: string } & Record<string, number | string>;

const HEIGHT = 240;
const PAD = { top: 12, right: 12, bottom: 26, left: 58 };

function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? rough;
  const whole = max <= 4 ? 1 : step;
  const ticks = [];
  for (let value = 0; value < max + whole; value += whole) ticks.push(value);
  return ticks;
}

const compact = (value: number, top: number) =>
  top >= 10000 ? new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value) : count(value);

/** Trend over time: lines for amounts, stacked columns for counts of outcomes. */
export function TimeChart({ rows, series, kind, format = count, title }: { rows: Row[]; series: Series[]; kind: "line" | "stack"; format?: (value: number) => string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const value = (row: Row, key: string) => Number(row[key]) || 0;
  const peak = Math.max(0, ...rows.map((row) => (kind === "stack" ? series.reduce((sum, s) => sum + value(row, s.key), 0) : Math.max(...series.map((s) => value(row, s.key))))));
  const ticks = niceTicks(peak);
  const top = ticks[ticks.length - 1];
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const band = plotWidth / Math.max(1, rows.length);
  const x = (index: number) => PAD.left + band * (index + 0.5);
  const y = (amount: number) => PAD.top + plotHeight * (1 - amount / top);
  const labelEvery = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor(plotWidth / 72))));
  const barWidth = Math.min(24, Math.max(2, band - 4));
  const move = (index: number) => setActive(Math.min(rows.length - 1, Math.max(0, index)));

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <ul className="flex flex-wrap gap-4">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-2 text-muted">
              <span aria-hidden className={kind === "line" ? "h-0.5 w-4 rounded" : "size-2.5 rounded-[3px]"} style={{ background: s.color }} />{s.name}
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setAsTable(!asTable)} className="rounded px-1 text-muted underline underline-offset-2 hover:text-ink">{asTable ? "Show chart" : "Show table"}</button>
      </div>
      <div ref={box} className="relative" style={{ minHeight: HEIGHT }}>
        {asTable ? (
          <div className="overflow-auto" style={{ maxHeight: HEIGHT }} tabIndex={0}>
            <table className="w-full text-left">
              <caption className="sr-only">{title}</caption>
              <thead className="sticky top-0 bg-panel text-[13px] text-muted"><tr><th className="py-1 font-medium">Period</th>{series.map((s) => <th key={s.key} className="py-1 text-right font-medium">{s.name}</th>)}</tr></thead>
              <tbody>{rows.map((row) => <tr key={row.bucket} className="border-t border-line"><td className="py-1.5">{bucketLabel(row.bucket, true)}</td>{series.map((s) => <td key={s.key} className="num py-1.5 text-right">{format(value(row, s.key))}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : width > 0 && rows.length > 0 && (
          <>
            <svg width={width} height={HEIGHT} role="img" aria-label={`${title}. Use the left and right arrow keys to read each period.`} tabIndex={0} className="block touch-pan-y rounded"
              onPointerMove={(event) => move(Math.floor((event.clientX - event.currentTarget.getBoundingClientRect().left - PAD.left) / band))}
              onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)}
              onKeyDown={(event) => { if (event.key === "ArrowRight") { event.preventDefault(); move((active ?? -1) + 1); } if (event.key === "ArrowLeft") { event.preventDefault(); move((active ?? rows.length) - 1); } }}>
              {ticks.map((tick) => (
                <g key={tick}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" />
                  <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={11.5} fill="var(--muted)" className="num">{compact(tick, top)}</text>
                </g>
              ))}
              {rows.map((row, index) => index % labelEvery === 0 && <text key={row.bucket} x={x(index)} y={HEIGHT - 7} textAnchor="middle" fontSize={11.5} fill="var(--muted)">{bucketLabel(row.bucket)}</text>)}
              {kind === "line" ? (
                <>
                  {active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotHeight} stroke="var(--muted)" />}
                  {series.map((s) => <path key={s.key} d={rows.map((row, index) => `${index ? "L" : "M"}${x(index)},${y(value(row, s.key))}`).join("")} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />)}
                  {active !== null && series.map((s) => <circle key={s.key} cx={x(active)} cy={y(value(rows[active], s.key))} r={5} fill={s.color} stroke="var(--panel)" strokeWidth={2} />)}
                </>
              ) : rows.map((row, index) => {
                let base = 0;
                const present = series.filter((s) => value(row, s.key) > 0);
                return (
                  <g key={row.bucket} opacity={active === null || active === index ? 1 : 0.55}>
                    {present.map((s, position) => {
                      const amount = value(row, s.key);
                      const bottom = y(base) - (position ? 2 : 0); // 2px gap between segments
                      base += amount;
                      const height = Math.max(1.5, bottom - y(base));
                      const left = x(index) - barWidth / 2;
                      const radius = position === present.length - 1 ? Math.min(4, height, barWidth / 2) : 0;
                      const upper = bottom - height;
                      return <path key={s.key} fill={s.color} d={`M${left},${bottom}V${upper + radius}Q${left},${upper} ${left + radius},${upper}H${left + barWidth - radius}Q${left + barWidth},${upper} ${left + barWidth},${upper + radius}V${bottom}Z`} />;
                    })}
                  </g>
                );
              })}
            </svg>
            {active !== null && rows[active] && (
              <div role="status" className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-md border border-line bg-panel px-3 py-2 shadow-lg"
                style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}>
                <div className="mb-1 text-[13px] text-muted">{bucketLabel(rows[active].bucket, true)}</div>
                {series.map((s) => (
                  <div key={s.key} className="flex items-center gap-2 whitespace-nowrap">
                    <span aria-hidden className="h-0.5 w-3 rounded" style={{ background: s.color }} /><strong className="num font-semibold">{format(value(rows[active], s.key))}</strong><span className="text-muted">{s.name}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Ranked amounts. One hue, because length already carries the value. */
export function BarList({ rows, format = count, className }: { rows: { key: string; name: string; value: number; detail?: string }[]; format?: (value: number) => string; className?: string }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className={cx("space-y-3", className)}>
      {rows.map((row) => (
        <li key={row.key}>
          <div className="mb-1 flex items-baseline justify-between gap-3"><span className="min-w-0 truncate">{row.name}</span><span className="num font-medium">{format(row.value)}</span></div>
          <div className="h-2"><div className="h-full min-w-0.5 rounded-r-[4px]" style={{ width: `${(row.value / max) * 100}%`, background: "var(--series-1)" }} /></div>
          {row.detail && <div className="mt-1 text-[13px] text-muted">{row.detail}</div>}
        </li>
      ))}
    </ul>
  );
}
