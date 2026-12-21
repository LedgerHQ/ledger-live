import type { BundleSize, BundleSizes } from "./summarise.ts";

export interface Limits {
  /** Changes within this share of the baseline, or within `noiseBytes`, count as flat. */
  noiseShare: number;
  noiseBytes: number;
  /** Growth allowed per 7 days, the larger of the two, scaled linearly to the compared window. */
  weeklyGrowthShare: number;
  weeklyGrowthBytes: number;
}

export const LIMITS: Limits = {
  noiseShare: 0.001,
  noiseBytes: 10_000,
  weeklyGrowthShare: 0.01,
  weeklyGrowthBytes: 50_000,
};

export const METRICS = ["total", "gzip", "initialJs"] as const satisfies (keyof BundleSize)[];
export type Metric = (typeof METRICS)[number];

export type Status = "shrank" | "flat" | "grew" | "over" | "new" | "gone";

export interface Comparison {
  bundle: string;
  metric: Metric;
  baseline: number | null;
  current: number | null;
  status: Status;
}

export function statusOf(
  baseline: number,
  current: number,
  days: number,
  limits: Limits = LIMITS,
): Status {
  const change = current - baseline;
  const noise = Math.max(baseline * limits.noiseShare, limits.noiseBytes);
  if (change < -noise) return "shrank";
  if (change <= noise) return "flat";
  const weeklyAllowance = Math.max(baseline * limits.weeklyGrowthShare, limits.weeklyGrowthBytes);
  const allowed = weeklyAllowance * (days / 7);
  return change <= allowed ? "grew" : "over";
}

export function compare(
  baseline: BundleSizes,
  current: BundleSizes,
  days: number,
  limits: Limits = LIMITS,
): Comparison[] {
  const bundles = [...new Set([...Object.keys(baseline), ...Object.keys(current)])].sort();
  return bundles.flatMap(bundle =>
    METRICS.map(metric => {
      const before = baseline[bundle]?.[metric] ?? null;
      const after = current[bundle]?.[metric] ?? null;
      let status: Status;
      if (before === null) status = "new";
      else if (after === null) status = "gone";
      else status = statusOf(before, after, days, limits);
      return { bundle, metric, baseline: before, current: after, status };
    }),
  );
}
