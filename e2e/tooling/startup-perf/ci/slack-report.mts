#!/usr/bin/env node
// The Slack job: the message of a run, passed or failed, from the jobs' results and the
// summary.json and measurement.txt of each measure job. Reads the environment and RESULTS_DIR;
// writes slack-payload.json, and slack-payload-secondary.json when SLACK_SECONDARY_CHANNEL is set.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ANCHOR_CRON, NIGHTLY_CRON } from "./resolve-refs.mts";
import {
  insideWorkingDir,
  isFailingVerdict,
  isInconclusiveVerdict,
  runStep,
  StepFailure,
} from "./step.mts";

/** What the message shows of a line of summary.json (src/analysis/analyze.ts's Row). */
export interface ResultRow {
  platform: string;
  scenario: string;
  measure: string;
  pairs: number;
  hl: { estimate: number; low: number | null; high: number | null } | null;
  verdict: string;
}

/** A measure job's measurement.txt: its platform, its scenarios in order, its Measure step's outcome. */
export interface Measurement {
  platform: string;
  scenarios: string[];
  outcome: string;
}

interface PlatformJobs {
  build: string;
  /** The accounts snapshot's job: skipped when the cache had the snapshot. */
  snapshot?: string;
  measure: string;
}

export interface RunReport {
  event: string;
  /** A scheduled run's cron: the nightly's or the anchor's; the plan fails on any other. */
  schedule: string;
  branch: string;
  preset: string;
  thresholdMs: string;
  pairs: string;
  labelA: string;
  labelB: string;
  scenarios: string[];
  runUrl: string;
  jobs: { plan: string; android: PlatformJobs; ios: PlatformJobs };
  rows: ResultRow[];
  measurements: Measurement[];
}

// Same order as the mobile E2E reports.
const PLATFORMS = [
  { key: "ios", name: "iOS", emoji: "🍏" },
  { key: "android", name: "Android", emoji: "🤖" },
] as const;

const UNFINISHED = new Set(["failure", "cancelled"]);

const escaped = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const signed = (ms: number) => {
  const rounded = Math.round(ms);
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
};

const pairsOf = (count: number) => `${count} ${count === 1 ? "pair" : "pairs"}`;

/** Pairs shown only when not the planned number. */
function differenceOf({ hl, pairs }: ResultRow, plannedPairs: string): string[] {
  if (!hl) return ["no pairs"];
  const interval =
    hl.low === null || hl.high === null ? [] : [`_[${signed(hl.low)}, ${signed(hl.high)}]_`];
  const count = pairs === Number(plannedPairs) ? [] : [pairsOf(pairs)];
  return [`\`${signed(hl.estimate)} ms\``, ...interval, ...count];
}

const SEPARATOR = "  ·  ";

type Mark = "✅" | "⚠️" | "❌";

interface Line {
  mark: Mark;
  /** A verdict that fails the measure job, so the job's failure needs no other line. */
  failing: boolean;
  text: string;
}

const markOf = (verdict: string): Mark => {
  if (isInconclusiveVerdict(verdict)) return "⚠️";
  return isFailingVerdict(verdict) ? "❌" : "✅";
};

/** Empty for a plain PASS: the ✅ says it. */
function headlineOf(verdict: string, thresholdMs: string): string {
  if (verdict === "PASS") return "";
  if (isInconclusiveVerdict(verdict)) {
    return isFailingVerdict(verdict)
      ? `Probably slower by more than ${thresholdMs} ms`
      : `Probably within ${thresholdMs} ms`;
  }
  return verdict.startsWith("FAIL: B is slower by more than ")
    ? `Slower by more than ${thresholdMs} ms`
    : verdict;
}

// summary.json still names the App startup time row "Debug screen".
const SHOWN_MEASURE = "Debug screen";
const SHOWN_MEASURE_NAME = "App startup time";

function scenarioLine(
  scenario: string,
  rows: ResultRow[],
  { thresholdMs, pairs }: Pick<RunReport, "thresholdMs" | "pairs">,
): Line {
  const row = rows.find(r => r.measure === SHOWN_MEASURE) ?? rows[0];
  const mark = markOf(row.verdict);
  const headline = headlineOf(row.verdict, thresholdMs);
  const parts = [...differenceOf(row, pairs), ...(headline ? [escaped(headline)] : [])];
  return {
    mark,
    failing: isFailingVerdict(row.verdict),
    text: `${mark} ${escaped(scenario)}: ${parts.join(SEPARATOR)}`,
  };
}

// Why a scenario has no rows, from its measure job's outcome.
const UNMEASURED = new Map([
  ["cancelled", "the measurement timed out or was cancelled"],
  ["skipped", "the measurement did not start, see the job log"],
  ["success", "its summary.json could not be downloaded or read, see the Slack report job log"],
]);

// A Measure step that did not finish, though its scenarios have rows.
const STOPPED = new Map([
  ["failure", "the measurement failed before the end, see the job log"],
  ["cancelled", "the measurement timed out or was cancelled before the end"],
]);

/**
 * Why the measure job of `scenario` stopped, when every scenario of that job has rows: it was on
 * its last one. A scenario without rows has its own line.
 */
function stopOf(report: RunReport, platform: string, scenario: string): string | undefined {
  const hasRows = (s: string) => report.rows.some(r => r.platform === platform && r.scenario === s);
  const stopped = report.measurements.find(
    m =>
      m.platform === platform &&
      STOPPED.has(m.outcome) &&
      m.scenarios.at(-1) === scenario &&
      m.scenarios.every(hasRows),
  );
  return stopped && STOPPED.get(stopped.outcome);
}

const failure = (text: string): Line => ({ mark: "❌", failing: true, text: `❌ ${text}` });

function platformLines(report: RunReport, platform: (typeof PLATFORMS)[number]): Line[] {
  const jobs = report.jobs[platform.key];
  if (UNFINISHED.has(jobs.build)) {
    return [failure("the build did not finish, so nothing was measured")];
  }
  if (jobs.build !== "success") return [];
  if (UNFINISHED.has(jobs.snapshot ?? "")) {
    return [failure("the accounts snapshot could not be made, so nothing was measured")];
  }
  const scenarioLines = report.scenarios.map(scenario => {
    const rows = report.rows.filter(r => r.platform === platform.key && r.scenario === scenario);
    if (rows.length) {
      const line = scenarioLine(scenario, rows, report);
      const stop = stopOf(report, platform.key, scenario);
      return stop
        ? {
            ...line,
            mark: "❌" as const,
            failing: true,
            text: `${line.text}${SEPARATOR}❌ ${stop}`,
          }
        : line;
    }
    // The scenario's own job when it wrote measurement.txt; Android has one job per scenario.
    const outcome =
      report.measurements.find(m => m.platform === platform.key && m.scenarios.includes(scenario))
        ?.outcome ?? jobs.measure;
    const unmeasured =
      UNMEASURED.get(outcome) ??
      "the measurement stopped before this scenario finished, see the job log";
    return failure(`${escaped(scenario)}: no result, ${unmeasured}`);
  });
  // A measure job whose failure no line explains, as when it wrote no measurement.txt.
  const unexplained = UNFINISHED.has(jobs.measure) && !scenarioLines.some(line => line.failing);
  if (!unexplained) return scenarioLines;
  const why =
    jobs.measure === "cancelled"
      ? "the measurement timed out or was cancelled after enough pairs"
      : "the measurement job failed after enough pairs, see its log";
  return [...scenarioLines, failure(why)];
}

interface Section {
  /** Empty for the plan's failure. */
  title: string;
  lines: Line[];
}

function sectionsOf(report: RunReport): Section[] {
  if (report.jobs.plan !== "success") {
    return [{ title: "", lines: [failure("The plan job could not resolve the builds")] }];
  }
  return PLATFORMS.map(platform => ({
    title: `${platform.emoji} *${platform.name}*`,
    lines: platformLines(report, platform),
  })).filter(section => section.lines.length);
}

export type Outcome = "passed" | "inconclusive" | "failed";

/** Failed when nothing was measured or a line is ❌, else inconclusive when a line is ⚠️. */
export function outcomeOf(report: RunReport): Outcome {
  const marks = sectionsOf(report).flatMap(section => section.lines.map(line => line.mark));
  if (!marks.length || marks.includes("❌")) return "failed";
  return marks.includes("⚠️") ? "inconclusive" : "passed";
}

/** When a preset's run fails, as in the README's preset table. */
function gateOf(preset: string, thresholdMs: string): string {
  if (preset === "aa-noise") return "fails on too few pairs";
  if (preset === "known-regression") {
    return `fails when B is not slower by more than ${thresholdMs} ms`;
  }
  return `fails when B is slower by more than ${thresholdMs} ms`;
}

// A scheduled run is named by its cron, which a failed plan, writing no preset, does not lose: the
// nightly, the anchor against a fixed older release, or a schedule the plan refused.
const SCHEDULED: Partial<Record<string, string>> = {
  [NIGHTLY_CRON]: " (Nightly)",
  [ANCHOR_CRON]: " (Anchor)",
};

function headerOf(report: RunReport): string {
  const kind = report.event === "schedule" ? (SCHEDULED[report.schedule] ?? " (Scheduled)") : "";
  return `:ledger-logo: Ledger Live Mobile Startup Perf${kind}`;
}

const withoutSha = (label: string) => label.replace(/ \([0-9a-f]{10}\)$/, "");

const code = (text: string) => `\`${escaped(text)}\``;

function contextOf(report: RunReport): string {
  const parts = report.branch ? [`Branch: ${code(report.branch)}`] : [];
  if (report.jobs.plan === "success") {
    const labelA = code(withoutSha(report.labelA));
    // A/A has no B.
    parts.push(
      report.preset === "aa-noise"
        ? `A/A on ${labelA}`
        : `${code(withoutSha(report.labelB))} (B) vs ${labelA} (A)`,
    );
    if (report.pairs) parts.push(`${report.pairs} pairs`);
  }
  return parts.join(SEPARATOR);
}

/** The message in the layout of the E2E reports (tools/actions/composites/e2e-slack-report). */
export function messageOf(report: RunReport): {
  outcome: Outcome;
  header: string;
  context: string;
  sections: Array<{ title: string; lines: string[] }>;
  footer: string;
} {
  const runLink = `<${report.runUrl}|View workflow run>`;
  const gate = gateOf(report.preset, report.thresholdMs);
  return {
    outcome: outcomeOf(report),
    header: headerOf(report),
    context: contextOf(report),
    sections: sectionsOf(report).map(({ title, lines }) => ({
      title,
      lines: lines.map(line => line.text),
    })),
    footer:
      report.jobs.plan === "success"
        ? `${escaped(report.preset)}${SEPARATOR}${gate}\n${SHOWN_MEASURE_NAME} B − A [95% interval]   ·   ${runLink}`
        : runLink,
  };
}

const COLORS: Record<Outcome, string> = {
  passed: "#33FF39",
  inconclusive: "#FFCC33",
  failed: "#FF333C",
};

export function payloadOf(report: RunReport, channel: string): object {
  const { outcome, header, context, sections, footer } = messageOf(report);
  const textOf = ({ title, lines }: { title: string; lines: string[] }) =>
    [title, ...lines].filter(Boolean).join("\n");
  // For notifications and clients without blocks.
  const plain = (text: string) => text.replaceAll(/[*`]|_(?=\[)|(?<=\])_/g, "");
  const fallback = [
    `${header.replace(":ledger-logo: ", "")}: ${outcome}`,
    ...(context ? [plain(context)] : []),
    ...sections.map(section => plain(textOf(section))),
    report.runUrl,
  ].join("\n");
  return {
    channel,
    // As in the E2E reports: the attachment holds the message, so a text would show it twice.
    text: " ",
    attachments: [
      {
        color: COLORS[outcome],
        fallback,
        blocks: [
          { type: "header", text: { type: "plain_text", text: header, emoji: true } },
          ...(context ? [{ type: "context", elements: [{ type: "mrkdwn", text: context }] }] : []),
          { type: "divider" },
          ...sections.map(section => ({
            type: "section",
            text: { type: "mrkdwn", text: textOf(section) },
          })),
          { type: "divider" },
          { type: "context", elements: [{ type: "mrkdwn", text: footer }] },
        ],
      },
    ],
  };
}

/** Each channel's payload by file name, the same message in both, as in the mobile E2E reports. */
export function payloadFilesOf(report: RunReport, env: NodeJS.ProcessEnv): Record<string, object> {
  const payload = payloadOf(report, env.SLACK_CHANNEL ?? "");
  const secondary = env.SLACK_SECONDARY_CHANNEL;
  return {
    "slack-payload.json": payload,
    ...(secondary ? { "slack-payload-secondary.json": { ...payload, channel: secondary } } : {}),
  };
}

/** A measurement.txt line, which the measure job writes: `<platform> <scenario,…> <outcome>`. */
export function measurementOf(text: string): Measurement {
  const [platform, scenarios, outcome, ...rest] = text.trim().split(" ");
  if (!platform || !scenarios || !outcome || rest.length) {
    throw new Error(`not "<platform> <scenarios> <outcome>": ${text.trim()}`);
  }
  return { platform, scenarios: scenarios.split(","), outcome };
}

function summaryOf(text: string): ResultRow[] {
  const rows: unknown = JSON.parse(text);
  if (!Array.isArray(rows)) throw new Error("not a list of rows");
  return rows as ResultRow[];
}

/** A file's contents, or nothing with a warning: one unreadable artifact leaves out its lines only. */
function readOrWarn<T>(file: string, parse: (text: string) => T): T[] {
  try {
    return [parse(readFileSync(file, "utf8"))];
  } catch (error) {
    console.log(`::warning::startup-perf slack-report: left out ${file}: ${String(error)}`);
    return [];
  }
}

export type Results = Pick<RunReport, "rows" | "measurements">;

/** Every summary.json and measurement.txt under `dir`, a folder per artifact; none without `dir`. */
export function resultsIn(dir: string): Results {
  let files: string[];
  try {
    files = readdirSync(dir, { recursive: true, encoding: "utf8" });
  } catch {
    return { rows: [], measurements: [] };
  }
  const named = (name: string) =>
    files.filter(file => path.basename(file) === name).map(file => path.join(dir, file));
  return {
    rows: named("summary.json").flatMap(file => readOrWarn(file, summaryOf).flat()),
    measurements: named("measurement.txt").flatMap(file => readOrWarn(file, measurementOf)),
  };
}

export function reportOf(env: NodeJS.ProcessEnv, { rows, measurements }: Results): RunReport {
  return {
    event: env.GITHUB_EVENT_NAME ?? "",
    schedule: env.SCHEDULE ?? "",
    branch: env.BRANCH ?? "",
    preset: env.PRESET ?? "",
    thresholdMs: env.THRESHOLD ?? "",
    pairs: env.PAIRS ?? "",
    labelA: env.LABEL_A ?? "",
    labelB: env.LABEL_B ?? "",
    scenarios: env.SCENARIOS ? (JSON.parse(env.SCENARIOS) as string[]) : [],
    runUrl: env.RUN_URL ?? "",
    jobs: {
      plan: env.PLAN ?? "",
      android: {
        build: env.ANDROID_BUILD ?? "",
        snapshot: env.ANDROID_SNAPSHOT ?? "",
        measure: env.ANDROID_MEASURE ?? "",
      },
      ios: {
        build: env.IOS_BUILD ?? "",
        snapshot: env.IOS_SNAPSHOT ?? "",
        measure: env.IOS_MEASURE ?? "",
      },
    },
    rows,
    measurements,
  };
}

function main(): void {
  const env = process.env;
  if (!env.RESULTS_DIR) throw new StepFailure("RESULTS_DIR is not set");
  const report = reportOf(env, resultsIn(insideWorkingDir(env.RESULTS_DIR)));
  const files = payloadFilesOf(report, env);
  for (const [file, payload] of Object.entries(files)) {
    writeFileSync(insideWorkingDir(file), JSON.stringify(payload));
  }
  console.log(JSON.stringify(files["slack-payload.json"], null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runStep("slack-report", main);
}
