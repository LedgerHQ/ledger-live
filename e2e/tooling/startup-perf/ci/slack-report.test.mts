import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import {
  measurementOf,
  messageOf,
  outcomeOf,
  payloadFilesOf,
  payloadOf,
  reportOf,
  type ResultRow,
  resultsIn,
  type RunReport,
} from "./slack-report.mts";
import { ANCHOR_CRON, NIGHTLY_CRON } from "./resolve-refs.mts";

const row = (
  platform: string,
  scenario: string,
  measure: string,
  [estimate, low, high]: [number, number | null, number | null],
  verdict = "PASS",
): ResultRow => ({ platform, scenario, measure, pairs: 20, hl: { estimate, low, high }, verdict });

const ROWS: ResultRow[] = [
  row("android", "no-accounts", "Debug screen", [-12.4, -40.2, 18.1]),
  row("android", "accounts", "Debug screen", [4, -20, 30]),
  row("ios", "no-accounts", "Debug screen", [-21.6, -36.1, 6.5]),
  row("ios", "accounts", "Debug screen", [-15.8, -38.6, 14.1]),
];

const GREEN: RunReport = {
  event: "schedule",
  schedule: NIGHTLY_CRON,
  branch: "develop",
  preset: "prod-vs-develop",
  thresholdMs: "100",
  pairs: "20",
  labelA: "live-mobile@4.27.1 (4444444444)",
  labelB: "develop (1111111111)",
  scenarios: ["no-accounts", "accounts"],
  runUrl: "https://github.com/LedgerHQ/ledger-live/actions/runs/1",
  jobs: {
    plan: "success",
    android: { build: "success", measure: "success" },
    ios: { build: "success", measure: "success" },
  },
  rows: ROWS,
  measurements: [],
};

const withJobs = (jobs: Partial<RunReport["jobs"]>, rows = ROWS): RunReport => ({
  ...GREEN,
  jobs: { ...GREEN.jobs, ...jobs },
  rows,
});

const linesOf = (report: RunReport, platform: "iOS" | "Android"): string[] =>
  messageOf(report).sections.find(section => section.title.includes(`*${platform}*`))?.lines ?? [];

describe("messageOf", () => {
  it("reports a green nightly in the E2E reports' layout, iOS first", () => {
    assert.deepEqual(messageOf(GREEN), {
      outcome: "passed",
      header: ":ledger-logo: Ledger Live Mobile Startup Perf (Nightly)",
      context: "Branch: `develop`  ·  `develop` (B) vs `live-mobile@4.27.1` (A)  ·  20 pairs",
      sections: [
        {
          title: "🍏 *iOS*",
          lines: [
            "✅ no-accounts: `-22 ms`  ·  _[-36, +7]_",
            "✅ accounts: `-16 ms`  ·  _[-39, +14]_",
          ],
        },
        {
          title: "🤖 *Android*",
          lines: [
            "✅ no-accounts: `-12 ms`  ·  _[-40, +18]_",
            "✅ accounts: `+4 ms`  ·  _[-20, +30]_",
          ],
        },
      ],
      footer:
        "prod-vs-develop  ·  fails when B is slower by more than 100 ms\nApp startup time B − A [95% interval]   ·   <https://github.com/LedgerHQ/ledger-live/actions/runs/1|View workflow run>",
    });
  });

  const inconclusive = (verdict: string, [low, high]: [number, number]) =>
    `${verdict} (inconclusive: [${low}, ${high}] contains 100 ms)`;

  it("shows a FAIL whose interval holds the threshold as probably slower, without a job line", () => {
    const fail = (interval: [number, number]) =>
      inconclusive("FAIL: B is slower by more than 100 ms", interval);
    const rows = [
      row("android", "no-accounts", "Debug screen", [181, 40, 478], fail([40, 478])),
    ].map(r => ({ ...r, pairs: 6 }));
    const report = {
      ...withJobs(
        {
          android: { build: "success", measure: "failure" },
          ios: { build: "skipped", measure: "skipped" },
        },
        rows,
      ),
      scenarios: ["no-accounts"],
    };
    const { outcome, sections } = messageOf(report);
    assert.equal(outcome, "inconclusive");
    assert.deepEqual(sections, [
      {
        title: "🤖 *Android*",
        lines: [
          "⚠️ no-accounts: `+181 ms`  ·  _[+40, +478]_  ·  6 pairs  ·  Probably slower by more than 100 ms",
        ],
      },
    ]);
  });

  it("shows a PASS whose interval holds the threshold as probably within it", () => {
    const rows = ROWS.map(r =>
      r.platform === "android" && r.scenario === "accounts" && r.measure === "Debug screen"
        ? {
            ...r,
            hl: { estimate: 41, low: -29.25, high: 108.75 },
            verdict: inconclusive("PASS", [-29, 109]),
          }
        : r,
    );
    const report = withJobs({}, rows);
    assert.equal(outcomeOf(report), "inconclusive");
    assert.equal(
      linesOf(report, "Android")[1],
      "⚠️ accounts: `+41 ms`  ·  _[-29, +109]_  ·  Probably within 100 ms",
    );
  });

  it("stays failed when a ❌ line sits next to a ⚠️ one", () => {
    const rows = ROWS.map(r => {
      if (r.platform !== "android" || r.measure !== "Debug screen") return r;
      return r.scenario === "accounts"
        ? { ...r, verdict: inconclusive("PASS", [-20, 130]) }
        : { ...r, verdict: "FAIL: B is slower by more than 100 ms" };
    });
    const report = withJobs({ android: { build: "success", measure: "failure" } }, rows);
    assert.equal(outcomeOf(report), "failed");
  });

  it("says a build did not finish instead of listing its scenarios", () => {
    const report = withJobs(
      { android: { build: "failure", measure: "skipped" } },
      ROWS.filter(r => r.platform === "ios"),
    );
    assert.equal(outcomeOf(report), "failed");
    assert.deepEqual(linesOf(report, "Android"), [
      "❌ the build did not finish, so nothing was measured",
    ]);
    assert.equal(linesOf(report, "iOS").length, 2);
  });

  it("says the accounts snapshot failed instead of listing the scenarios it held back", () => {
    const report = withJobs(
      { ios: { build: "success", snapshot: "failure", measure: "skipped" } },
      ROWS.filter(r => r.platform === "android"),
    );
    assert.equal(outcomeOf(report), "failed");
    assert.deepEqual(linesOf(report, "iOS"), [
      "❌ the accounts snapshot could not be made, so nothing was measured",
    ]);
  });

  it("says which scenario has no result when a measure job timed out", () => {
    const report = withJobs(
      { android: { build: "success", measure: "cancelled" } },
      ROWS.filter(r => !(r.platform === "android" && r.scenario === "accounts")),
    );
    const lines = linesOf(report, "Android");
    assert.equal(outcomeOf(report), "failed");
    assert.match(lines[0], /^✅ no-accounts: `/);
    assert.equal(lines[1], "❌ accounts: no result, the measurement timed out or was cancelled");
  });

  it("leaves out a platform a dispatch did not select, and the nightly from its header", () => {
    const report = {
      ...withJobs(
        { android: { build: "skipped", measure: "skipped" } },
        ROWS.filter(r => r.platform === "ios"),
      ),
      event: "workflow_dispatch",
    };
    const { outcome, header, sections } = messageOf(report);
    assert.equal(outcome, "passed");
    assert.equal(header, ":ledger-logo: Ledger Live Mobile Startup Perf");
    assert.deepEqual(
      sections.map(section => section.title),
      ["🍏 *iOS*"],
    );
  });

  it("calls a scheduled run of an unknown cron, whose plan fails, neither nightly nor anchor", () => {
    const unknown = { ...GREEN, schedule: "48 3 * * 1-5", preset: "" };
    assert.equal(
      messageOf({ ...unknown, jobs: { ...GREEN.jobs, plan: "failure" } }).header,
      ":ledger-logo: Ledger Live Mobile Startup Perf (Scheduled)",
    );
  });

  it("calls a scheduled anchor run the anchor, not the nightly, in its header", () => {
    const anchor = {
      ...GREEN,
      schedule: ANCHOR_CRON,
      preset: "anchor",
      labelA: "live-mobile@4.29.0 (6464646464)",
    };
    const { header, context, footer } = messageOf(anchor);
    assert.equal(header, ":ledger-logo: Ledger Live Mobile Startup Perf (Anchor)");
    assert.equal(
      context,
      "Branch: `develop`  ·  `develop` (B) vs `live-mobile@4.29.0` (A)  ·  20 pairs",
    );
    assert.ok(footer.startsWith("anchor  ·  fails when B is slower by more than 100 ms\n"));
    // A failed plan writes no preset: the run's cron still names it.
    const failedPlan = { ...anchor, preset: "", jobs: { ...anchor.jobs, plan: "failure" } };
    assert.equal(messageOf(failedPlan).header, header);
  });

  it("reports a plan failure on its own", () => {
    const report = withJobs(
      {
        plan: "failure",
        android: { build: "skipped", measure: "skipped" },
        ios: { build: "skipped", measure: "skipped" },
      },
      [],
    );
    assert.deepEqual(messageOf(report), {
      outcome: "failed",
      header: ":ledger-logo: Ledger Live Mobile Startup Perf (Nightly)",
      context: "Branch: `develop`",
      sections: [{ title: "", lines: ["❌ The plan job could not resolve the builds"] }],
      footer: "<https://github.com/LedgerHQ/ledger-live/actions/runs/1|View workflow run>",
    });
  });

  it("shows a thin phase's estimate without an interval", () => {
    const thin = "Not enough pairs: 2 before the device swap, 4 after (3 needed on each side)";
    const rows = [
      { ...row("ios", "no-accounts", "Debug screen", [12, null, null], thin), pairs: 6 },
    ];
    const report = withJobs(
      {
        android: { build: "skipped", measure: "skipped" },
        ios: { build: "success", measure: "failure" },
      },
      rows,
    );
    assert.deepEqual(linesOf({ ...report, scenarios: ["no-accounts"] }, "iOS"), [
      `❌ no-accounts: \`+12 ms\`  ·  6 pairs  ·  ${thin}`,
    ]);
  });

  it("gives the planned pairs in the context line, and a line's own when it has fewer", () => {
    const rows = ROWS.map(r =>
      r.platform === "ios" && r.scenario === "accounts" ? { ...r, pairs: 14 } : r,
    );
    const report = withJobs({}, rows);
    assert.ok(messageOf(report).context.endsWith("  ·  20 pairs"));
    assert.deepEqual(linesOf(report, "iOS"), [
      "✅ no-accounts: `-22 ms`  ·  _[-36, +7]_",
      "✅ accounts: `-16 ms`  ·  _[-39, +14]_  ·  14 pairs",
    ]);
    assert.ok(linesOf(report, "Android").every(line => !line.includes("pairs")));
  });

  it("counts a single pair as one", () => {
    const rows = ROWS.map(r => (r.platform === "android" ? { ...r, pairs: 1 } : r));
    assert.equal(
      linesOf(withJobs({}, rows), "Android")[0],
      "✅ no-accounts: `-12 ms`  ·  _[-40, +18]_  ·  1 pair",
    );
  });

  it("states known-regression's gate and greens a detected regression, with its verdict", () => {
    const notDetected = "Not detected: B − A is 20 ms [0, 40], not above 100 ms";
    const rows = [
      row("ios", "no-accounts", "Debug screen", [300, 260, 340], "Detected: B is 300 ms slower"),
      row("ios", "accounts", "Debug screen", [20, 0, 40], notDetected),
    ];
    const report = withJobs(
      {
        android: { build: "skipped", measure: "skipped" },
        ios: { build: "success", measure: "failure" },
      },
      rows,
    );
    const dispatch = { ...report, event: "workflow_dispatch", preset: "known-regression" };
    const lines = linesOf(dispatch, "iOS");
    assert.equal(outcomeOf(dispatch), "failed");
    assert.match(
      lines[0],
      /^✅ no-accounts: `\+300 ms` {2}· {2}_\[\+260, \+340\]_ {2}· {2}Detected: B is 300 ms slower$/,
    );
    assert.match(lines[1], /^❌ accounts: `\+20 ms` .* {2}· {2}Not detected: /);
    assert.match(
      messageOf(dispatch).footer,
      /^known-regression {2}· {2}fails when B is not slower by more than 100 ms\n/,
    );
  });

  it("states aa-noise's gate, keeps a biased setup green and names its one build", () => {
    const rows = [
      row("ios", "no-accounts", "Debug screen", [3, -12, 18], "OK: resolves about ±15 ms"),
      row("ios", "accounts", "Debug screen", [25, 10, 40], "Biased: resolves about ±15 ms"),
    ];
    const report = withJobs({ android: { build: "skipped", measure: "skipped" } }, rows);
    const dispatch = {
      ...report,
      event: "workflow_dispatch",
      preset: "aa-noise",
      labelA: "ci/foo (abcdef0123)",
      labelB: "the same binary",
    };
    const { outcome, context, footer } = messageOf(dispatch);
    assert.equal(outcome, "passed");
    assert.deepEqual(linesOf(dispatch, "iOS"), [
      "✅ no-accounts: `+3 ms`  ·  _[-12, +18]_  ·  OK: resolves about ±15 ms",
      "✅ accounts: `+25 ms`  ·  _[+10, +40]_  ·  Biased: resolves about ±15 ms",
    ]);
    assert.equal(context, "Branch: `develop`  ·  A/A on `ci/foo`  ·  20 pairs");
    assert.match(footer, /^aa-noise {2}· {2}fails on too few pairs\n/);
  });

  it("strips the commit the plan adds at the end of a label only", () => {
    const report = {
      ...GREEN,
      preset: "known-regression",
      labelB: "develop (1111111111) with LIVE-36190 re-added (2222222222)",
    };
    assert.match(
      messageOf(report).context,
      / {2}`develop \(1111111111\) with LIVE-36190 re-added` \(B\) vs /,
    );
  });

  it("escapes the mrkdwn context and lines", () => {
    const report = {
      ...GREEN,
      labelB: "feat/a<b>&c (1111111111)",
      scenarios: ["a<b"],
      rows: [{ ...ROWS[0], scenario: "a<b" }],
    };
    assert.match(messageOf(report).context, / {2}`feat\/a&lt;b&gt;&amp;c` \(B\) vs /);
    assert.match(linesOf(report, "Android")[0], /^✅ a&lt;b: `/);
  });
});

describe("outcomeOf", () => {
  it("needs at least one platform measured", () => {
    const skipped = { build: "skipped", measure: "skipped" };
    assert.equal(outcomeOf(withJobs({ android: skipped, ios: skipped }, [])), "failed");
  });

  it("explains a measure job that failed or timed out after its rows all passed", () => {
    const report = withJobs({
      android: { build: "success", measure: "failure" },
      ios: { build: "success", measure: "cancelled" },
    });
    assert.equal(outcomeOf(report), "failed");
    assert.deepEqual(linesOf(report, "iOS").slice(2), [
      "❌ the measurement timed out or was cancelled after enough pairs",
    ]);
    assert.deepEqual(linesOf(report, "Android").slice(2), [
      "❌ the measurement job failed after enough pairs, see its log",
    ]);
  });

  const android = (scenario: string, outcome: string) => ({
    platform: "android",
    scenarios: [scenario],
    outcome,
  });

  it("names a scenario whose measurement failed after enough pairs, next to a failing verdict", () => {
    const fail = "FAIL: B is slower by more than 100 ms";
    const rows = ROWS.map(r =>
      r.platform === "android" && r.scenario === "no-accounts" ? { ...r, verdict: fail } : r,
    );
    const report = {
      ...withJobs({ android: { build: "success", measure: "failure" } }, rows),
      measurements: [android("no-accounts", "success"), android("accounts", "failure")],
    };
    const lines = linesOf(report, "Android");
    assert.equal(outcomeOf(report), "failed");
    assert.match(
      lines[0],
      /^❌ no-accounts: `-12 ms` {2}· {2}_\[-40, \+18\]_ {2}· {2}Slower by more than 100 ms$/,
    );
    assert.equal(
      lines[1],
      "✅ accounts: `+4 ms`  ·  _[-20, +30]_  ·  ❌ the measurement failed before the end, see the job log",
    );
    assert.equal(lines.length, 2);
  });

  it("puts a stopped iOS job on its last scenario, or on the scenario it never finished", () => {
    const ios = (outcome: string) => ({
      platform: "ios",
      scenarios: ["no-accounts", "accounts"],
      outcome,
    });
    const both = linesOf(
      {
        ...withJobs({ ios: { build: "success", measure: "cancelled" } }),
        measurements: [ios("cancelled")],
      },
      "iOS",
    );
    assert.equal(both[0], "✅ no-accounts: `-22 ms`  ·  _[-36, +7]_");
    assert.match(both[1], / {2}· {2}❌ the measurement timed out or was cancelled before the end$/);
    const firstOnly = linesOf(
      {
        ...withJobs(
          { ios: { build: "success", measure: "failure" } },
          ROWS.filter(r => !(r.platform === "ios" && r.scenario === "accounts")),
        ),
        measurements: [ios("failure")],
      },
      "iOS",
    );
    assert.equal(firstOnly[0], "✅ no-accounts: `-22 ms`  ·  _[-36, +7]_");
    assert.equal(
      firstOnly[1],
      "❌ accounts: no result, the measurement stopped before this scenario finished, see the job log",
    );
  });

  it("takes a missing scenario's reason from its own measure job", () => {
    const report = {
      ...withJobs(
        { android: { build: "success", measure: "failure" } },
        ROWS.filter(r => !(r.platform === "android" && r.scenario === "accounts")).map(r =>
          r.platform === "android" ? { ...r, verdict: "FAIL: B is slower by more than 100 ms" } : r,
        ),
      ),
      measurements: [android("no-accounts", "success"), android("accounts", "success")],
    };
    assert.equal(
      linesOf(report, "Android")[1],
      "❌ accounts: no result, its summary.json could not be downloaded or read, see the Slack report job log",
    );
  });

  it("needs a result for every measured scenario, even when its jobs succeeded", () => {
    const report = withJobs(
      {},
      ROWS.filter(r => !(r.platform === "android" && r.scenario === "accounts")),
    );
    assert.equal(outcomeOf(report), "failed");
    assert.equal(
      linesOf(report, "Android")[1],
      "❌ accounts: no result, its summary.json could not be downloaded or read, see the Slack report job log",
    );
  });
});

describe("payloadOf", () => {
  type Block = { type: string; text?: { text: string }; elements?: Array<{ text: string }> };
  type Payload = {
    channel: string;
    text: string;
    attachments: Array<{ color: string; fallback: string; blocks: Block[] }>;
  };

  it("posts the E2E reports' blocks, a section per platform, with the whole report as its fallback", () => {
    const payload = payloadOf(GREEN, "C123") as Payload;
    const { header, context, footer } = messageOf(GREEN);
    const [attachment] = payload.attachments;
    assert.equal(payload.channel, "C123");
    assert.equal(payload.text, " ");
    assert.equal(attachment.color, "#33FF39");
    assert.deepEqual(
      attachment.blocks.map(block => block.type),
      ["header", "context", "divider", "section", "section", "divider", "context"],
    );
    assert.equal(attachment.blocks[0].text?.text, header);
    assert.equal(attachment.blocks[1].elements?.[0].text, context);
    assert.deepEqual(
      attachment.blocks.filter(block => block.type === "section").map(block => block.text?.text),
      [
        "🍏 *iOS*\n✅ no-accounts: `-22 ms`  ·  _[-36, +7]_\n✅ accounts: `-16 ms`  ·  _[-39, +14]_",
        "🤖 *Android*\n✅ no-accounts: `-12 ms`  ·  _[-40, +18]_\n✅ accounts: `+4 ms`  ·  _[-20, +30]_",
      ],
    );
    assert.equal(attachment.blocks.at(-1)?.elements?.[0].text, footer);
    assert.equal(
      attachment.fallback,
      [
        "Ledger Live Mobile Startup Perf (Nightly): passed",
        "Branch: develop  ·  develop (B) vs live-mobile@4.27.1 (A)  ·  20 pairs",
        "🍏 iOS\n✅ no-accounts: -22 ms  ·  [-36, +7]\n✅ accounts: -16 ms  ·  [-39, +14]",
        "🤖 Android\n✅ no-accounts: -12 ms  ·  [-40, +18]\n✅ accounts: +4 ms  ·  [-20, +30]",
        "https://github.com/LedgerHQ/ledger-live/actions/runs/1",
      ].join("\n"),
    );
  });

  it("leaves out an empty context line, as when a failed plan's branch is unknown", () => {
    const report = { ...withJobs({ plan: "failure" }, []), branch: "" };
    const [attachment] = (payloadOf(report, "C123") as Payload).attachments;
    assert.deepEqual(
      attachment.blocks.map(block => block.type),
      ["header", "divider", "section", "divider", "context"],
    );
    assert.equal(attachment.blocks[2].text?.text, "❌ The plan job could not resolve the builds");
    assert.equal(
      attachment.fallback,
      [
        "Ledger Live Mobile Startup Perf (Nightly): failed",
        "❌ The plan job could not resolve the builds",
        "https://github.com/LedgerHQ/ledger-live/actions/runs/1",
      ].join("\n"),
    );
  });

  it("turns the bar red on a failed run", () => {
    const failed = withJobs({ android: { build: "failure", measure: "skipped" } });
    assert.equal((payloadOf(failed, "C123") as Payload).attachments[0].color, "#FF333C");
  });

  it("turns the bar yellow on an inconclusive run", () => {
    const verdict = "PASS (inconclusive: [-29, 109] contains 100 ms)";
    const inconclusive = withJobs(
      {},
      ROWS.map(r => ({ ...r, verdict })),
    );
    const [attachment] = (payloadOf(inconclusive, "C123") as Payload).attachments;
    assert.equal(attachment.color, "#FFCC33");
    assert.match(attachment.fallback, /: inconclusive\n/);
  });
});

describe("payloadFilesOf", () => {
  type Posted = { channel: string; attachments: unknown };

  it("posts to the results channel alone when no second channel is set", () => {
    const files = payloadFilesOf(GREEN, { SLACK_CHANNEL: "C1", SLACK_SECONDARY_CHANNEL: "" });
    assert.deepEqual(Object.keys(files), ["slack-payload.json"]);
    assert.equal((files["slack-payload.json"] as Posted).channel, "C1");
  });

  it("posts the same message to the second channel", () => {
    const files = payloadFilesOf(GREEN, { SLACK_CHANNEL: "C1", SLACK_SECONDARY_CHANNEL: "C2" });
    const first = files["slack-payload.json"] as Posted;
    const second = files["slack-payload-secondary.json"] as Posted;
    assert.equal(second.channel, "C2");
    assert.deepEqual(second.attachments, first.attachments);
  });
});

describe("resultsIn", () => {
  const root = mkdtempSync(path.join(tmpdir(), "slack-report-"));
  after(() => rmSync(root, { recursive: true, force: true }));
  const resultsDir = (name: string, artifacts: Record<string, Record<string, string>>) => {
    const dir = path.join(root, name);
    for (const [artifact, files] of Object.entries(artifacts)) {
      mkdirSync(path.join(dir, artifact), { recursive: true });
      for (const [file, content] of Object.entries(files)) {
        writeFileSync(path.join(dir, artifact, file), content);
      }
    }
    return dir;
  };

  it("reads every artifact's summary.json and measurement.txt", () => {
    const dir = resultsDir("all", {
      "startup-perf-results-android-no-accounts": {
        "summary.json": JSON.stringify(ROWS.slice(0, 1)),
        "measurement.txt": "android no-accounts failure\n",
        "samples.jsonl": "{}\n",
      },
      "startup-perf-results-ios": {
        "summary.json": JSON.stringify(ROWS.slice(2)),
        "measurement.txt": "ios no-accounts,accounts success\n",
      },
    });
    const { rows, measurements } = resultsIn(dir);
    assert.equal(rows.length, 3);
    assert.deepEqual(
      measurements.sort((a, b) => a.platform.localeCompare(b.platform)),
      [
        { platform: "android", scenarios: ["no-accounts"], outcome: "failure" },
        { platform: "ios", scenarios: ["no-accounts", "accounts"], outcome: "success" },
      ],
    );
  });

  it("leaves out a file it cannot read with a warning, and reads the others", t => {
    const dir = resultsDir("corrupt", {
      "startup-perf-results-android-accounts": {
        "summary.json": '[{"platform": "android"',
        "measurement.txt": "android\n",
      },
      "startup-perf-results-ios": { "summary.json": JSON.stringify(ROWS.slice(2)) },
      "startup-perf-results-android-no-accounts": { "summary.json": "{}" },
    });
    const log = t.mock.method(console, "log", () => {});
    const { rows, measurements } = resultsIn(dir);
    assert.equal(rows.length, 2);
    assert.deepEqual(measurements, []);
    const warnings = log.mock.calls.map(call => String(call.arguments[0]));
    assert.equal(warnings.length, 3);
    assert.ok(
      warnings.every(line => line.startsWith("::warning::startup-perf slack-report: left out ")),
    );
  });

  it("finds nothing when no artifact was downloaded", () => {
    assert.deepEqual(resultsIn(path.join(root, "absent")), { rows: [], measurements: [] });
  });
});

describe("measurementOf", () => {
  it("reads the platform, the scenarios in order and the outcome", () => {
    assert.deepEqual(measurementOf("ios no-accounts,accounts cancelled\n"), {
      platform: "ios",
      scenarios: ["no-accounts", "accounts"],
      outcome: "cancelled",
    });
  });

  it("refuses a line without its three fields", () => {
    assert.throws(
      () => measurementOf("android accounts"),
      /not "<platform> <scenarios> <outcome>"/,
    );
  });
});

describe("reportOf", () => {
  it("reads the jobs' results and the plan's outputs", () => {
    const report = reportOf(
      {
        GITHUB_EVENT_NAME: "schedule",
        BRANCH: "develop",
        PRESET: "prod-vs-develop",
        THRESHOLD: "100",
        PAIRS: "20",
        LABEL_A: "a",
        LABEL_B: "b",
        SCENARIOS: '["no-accounts","accounts"]',
        RUN_URL: "url",
        PLAN: "success",
        ANDROID_BUILD: "success",
        ANDROID_SNAPSHOT: "success",
        ANDROID_MEASURE: "cancelled",
        IOS_BUILD: "skipped",
        IOS_SNAPSHOT: "skipped",
        IOS_MEASURE: "skipped",
      },
      { rows: [], measurements: [] },
    );
    assert.deepEqual(report.scenarios, ["no-accounts", "accounts"]);
    assert.equal(report.pairs, "20");
    assert.equal(report.branch, "develop");
    assert.deepEqual(report.jobs, {
      plan: "success",
      android: { build: "success", snapshot: "success", measure: "cancelled" },
      ios: { build: "skipped", snapshot: "skipped", measure: "skipped" },
    });
  });

  it("has no scenarios when the plan failed", () => {
    assert.deepEqual(reportOf({}, { rows: [], measurements: [] }).scenarios, []);
  });
});
