import { appendFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  compare,
  type Comparison,
  LIMITS,
  type Limits,
  type Metric,
  type Status,
} from "./compare.ts";
import { type BundleSizes, sizesIn } from "./summarise.ts";

export interface Side {
  ref: string;
  sha: string;
  sizes: BundleSizes;
}

export interface RunContext {
  repoUrl: string;
  runUrl: string;
  days: number;
  baselineFromDays: boolean;
  current: Side;
  baseline: Side;
}

const STATUS_RANK: Status[] = ["over", "grew", "new", "gone", "shrank", "flat"];
const STATUS_EMOJI: Record<Status, string> = {
  over: "🔴",
  grew: "🟡",
  new: "🆕",
  gone: "➖",
  shrank: "🟢",
  flat: "🟢",
};
const METRIC_LABEL: Record<Metric, string> = {
  total: "total",
  gzip: "gzip",
  initialJs: "initial JS",
};

export function formatBytes(bytes: number): string {
  if (Math.abs(bytes) >= 1_000_000) return `${(bytes / 1_000_000).toFixed(2)} MB`;
  return `${(bytes / 1_000).toFixed(1)} KB`;
}

export function formatChange({ baseline, current }: Comparison): string {
  if (baseline === null || current === null || baseline === 0) return "";
  const percent = ((current - baseline) / baseline) * 100;
  return ` (${percent >= 0 ? "+" : ""}${percent.toFixed(1)} %)`;
}

export function worstStatus(rows: Comparison[]): Status {
  return STATUS_RANK.find(status => rows.some(row => row.status === status)) ?? "flat";
}

function byBundle(rows: Comparison[]): Map<string, Comparison[]> {
  const bundles = new Map<string, Comparison[]>();
  for (const row of rows) bundles.set(row.bundle, [...(bundles.get(row.bundle) ?? []), row]);
  return bundles;
}

export function bundleLineOf(bundle: string, rows: Comparison[]): string {
  const metrics = rows
    .map(
      row =>
        `${METRIC_LABEL[row.metric]} ${formatBytes(row.current ?? row.baseline ?? 0)}${formatChange(row)}`,
    )
    .join(" · ");
  return `${STATUS_EMOJI[worstStatus(rows)]} *${bundle}*: ${metrics}`;
}

const formatShare = (share: number) => `${(share * 100).toFixed(1)} %`;

export function limitTextOf(days: number, limits: Limits = LIMITS): string {
  const weekly = `${formatShare(limits.weeklyGrowthShare)} or ${formatBytes(limits.weeklyGrowthBytes)}`;
  const noise = `${formatShare(limits.noiseShare)} or ${formatBytes(limits.noiseBytes)}`;
  return `Allowed growth: ${weekly} a week, whichever is larger, scaled to ${days} days. Changes under ${noise} count as flat.`;
}

export function headlineOf(rows: Comparison[]): string {
  const over = new Set(rows.filter(row => row.status === "over").map(row => row.bundle)).size;
  if (over > 0)
    return `📦 Bundle sizes: ${over} bundle${over > 1 ? "s" : ""} over the growth limit`;
  return "📦 Bundle sizes: within the growth limit";
}

function commitLink(repoUrl: string, side: Side): string {
  return `<${repoUrl}/commit/${side.sha}|\`${side.sha.slice(0, 10)}\`>`;
}

function againstOf(
  { baselineFromDays, baseline, days }: RunContext,
  baselineCommit: string,
): string {
  return baselineFromDays
    ? `${baselineCommit}, ${days} days earlier`
    : `${baselineCommit} (\`${baseline.ref}\`)`;
}

function missingSides(context: RunContext): string[] {
  return (["current", "baseline"] as const).filter(
    side => Object.keys(context[side].sizes).length === 0,
  );
}

export function slackPayloadOf(context: RunContext, channel: string) {
  const { repoUrl, runUrl, days, current, baseline } = context;
  const runLink = `<${runUrl}|Workflow run>`;
  const missing = missingSides(context);
  if (missing.length > 0) {
    const text = `❌ Bundle size report failed: no Rsdoctor data for the ${missing.join(" and ")} commit`;
    return {
      channel,
      text,
      blocks: [
        { type: "section", text: { type: "mrkdwn", text: `*${text}*` } },
        { type: "context", elements: [{ type: "mrkdwn", text: `:github: ${runLink}` }] },
      ],
    };
  }
  const rows = compare(baseline.sizes, current.sizes, days);
  const lines = [...byBundle(rows)].map(([bundle, bundleRows]) => bundleLineOf(bundle, bundleRows));
  const headline = headlineOf(rows);
  return {
    channel,
    text: headline,
    blocks: [
      { type: "header", text: { type: "plain_text", text: headline } },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text:
            `\`${current.ref}\` ${commitLink(repoUrl, current)} against ` +
            againstOf(context, commitLink(repoUrl, baseline)),
        },
      },
      { type: "section", text: { type: "mrkdwn", text: lines.join("\n") } },
      {
        type: "context",
        elements: [{ type: "mrkdwn", text: `${limitTextOf(days)}\n:github: ${runLink}` }],
      },
    ],
  };
}

export function markdownOf(context: RunContext): string {
  const { days, current, baseline } = context;
  const missing = missingSides(context);
  if (missing.length > 0) return `## ❌ No Rsdoctor data for the ${missing.join(" and ")} commit\n`;
  const rows = compare(baseline.sizes, current.sizes, days);
  const table = rows.map(
    row =>
      `| ${STATUS_EMOJI[row.status]} | ${row.bundle} | ${METRIC_LABEL[row.metric]} | ` +
      `${row.baseline === null ? "" : formatBytes(row.baseline)} | ` +
      `${row.current === null ? "" : formatBytes(row.current)} | ${formatChange(row).trim()} |`,
  );
  return [
    `## ${headlineOf(rows)}`,
    "",
    `\`${current.ref}\` \`${current.sha}\` against ${againstOf(context, `\`${baseline.sha}\``)}.`,
    "",
    "| | Bundle | Metric | Baseline | Current | Change |",
    "| --- | --- | --- | --- | --- | --- |",
    ...table,
    "",
    limitTextOf(days),
    "",
  ].join("\n");
}

function requiredEnv(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

export function contextFrom(env: NodeJS.ProcessEnv): RunContext {
  return {
    repoUrl: requiredEnv(env, "REPO_URL"),
    runUrl: requiredEnv(env, "RUN_URL"),
    days: Number(requiredEnv(env, "DAYS")),
    baselineFromDays: env.BASELINE_FROM_DAYS !== "false",
    current: {
      ref: requiredEnv(env, "CURRENT_REF"),
      sha: requiredEnv(env, "CURRENT_SHA"),
      sizes: sizesIn(requiredEnv(env, "CURRENT_DIR")),
    },
    baseline: {
      ref: requiredEnv(env, "BASELINE_REF"),
      sha: requiredEnv(env, "BASELINE_SHA"),
      sizes: sizesIn(requiredEnv(env, "BASELINE_DIR")),
    },
  };
}

function main(env: NodeJS.ProcessEnv) {
  const context = contextFrom(env);
  const summary = markdownOf(context);
  process.stdout.write(summary);
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, summary);
  if (env.SLACK_CHANNEL) {
    const payload = slackPayloadOf(context, env.SLACK_CHANNEL);
    writeFileSync(requiredEnv(env, "SLACK_PAYLOAD"), JSON.stringify(payload));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main(process.env);
