import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { jsonDifferences } from "./collect.mjs";
import { render } from "./render.mjs";
import { VerdictError, applyVerdicts, parseReport } from "./report.mjs";

const SHA = "0123456789abcdef0123456789abcdef01234567";
const REVIEWED = "swap/swapETH_SOL.spec.ts";
const STALE_USERDATA = "userdata skip-onboarding.json is stale: differs at data.settings";

function collected({ deterministic = [], uncommitted = [] } = {}) {
  return {
    meta: {
      generatedAt: "2026-12-07T12:00:00.000Z",
      sha: SHA,
      uncommitted,
      mode: "full",
      modeReason: "--full requested",
      baselineSha: null,
      detoxRoot: "e2e/mobile",
      wdioRoot: "e2e/mobile-v2",
      reportPath: "e2e/mobile-v2/MIGRATION.md",
    },
    rows: [
      {
        key: REVIEWED,
        detoxSpec: REVIEWED,
        wdioSpec: "swapETH_SOL.spec.ts",
        area: "swap",
        tms: ["B2CQA-2748"],
        status: deterministic.length ? "out of sync" : "in sync",
        needsReview: true,
        carried: false,
        deterministic,
        candidates: [],
        findings: [],
      },
      {
        key: "send/sendBTC.spec.ts",
        detoxSpec: "send/sendBTC.spec.ts",
        wdioSpec: null,
        area: "send",
        tms: [],
        status: "pending",
        needsReview: false,
        carried: false,
        deterministic: [],
        candidates: [],
        findings: [],
      },
    ],
    notes: { unusedWdioUserdata: [], dynamicUserdata: [] },
  };
}

describe("report", () => {
  it("records the commit, the time and the uncommitted changes in the header", () => {
    const report = render(collected({ uncommitted: ["e2e/mobile-v2/flows/swap.flows.ts"] }), [
      { key: REVIEWED, status: "in sync" },
    ]);

    assert.match(report, new RegExp(`^<!-- baseline-sha: ${SHA} -->`));
    assert.match(report, /\| Generated \| 2026-12-07T12:00:00\.000Z \|/);
    assert.match(
      report,
      /\| Uncommitted changes \| yes, compared as on disk: `e2e\/mobile-v2\/flows\/swap\.flows\.ts` \|/,
    );
  });

  it("reads back whether the report was made with uncommitted changes", () => {
    const report = render(collected({ uncommitted: ["e2e/mobile-v2/flows/swap.flows.ts"] }), [
      { key: REVIEWED, status: "in sync" },
    ]);
    assert.equal(parseReport(report).uncommitted, true);
  });

  it("explains every column and every status", () => {
    const report = render(collected(), [{ key: REVIEWED, status: "in sync" }]);
    for (const column of ["Detox spec", "WDIO spec", "Area", "TMS", "Status", "Findings"]) {
      assert.match(report, new RegExp(`^\\| ${column} \\| `, "m"));
    }
    for (const status of ["pending", "in sync", "out of sync"]) {
      assert.match(report, new RegExp(`^\\| ${status} \\| [A-Z]`, "m"));
    }
  });

  it("reads back the rows and the commit it wrote", () => {
    const input = collected({ deterministic: [STALE_USERDATA] });
    const parsed = parseReport(
      render(input, [
        { key: REVIEWED, status: "out of sync", findings: ["[iOS] a | piped \\| finding\\"] },
      ]),
    );

    assert.equal(parsed.baselineSha, SHA);
    assert.equal(parsed.uncommitted, false);
    assert.deepEqual(parsed.rows, [
      {
        key: REVIEWED,
        detoxSpec: REVIEWED,
        wdioSpec: "swapETH_SOL.spec.ts",
        area: "swap",
        status: "out of sync",
        findings: [STALE_USERDATA, "[iOS] a | piped \\| finding\\"],
      },
      {
        key: "send/sendBTC.spec.ts",
        detoxSpec: "send/sendBTC.spec.ts",
        wdioSpec: null,
        area: "send",
        status: "pending",
        findings: [],
      },
    ]);
  });

  it("refuses a reviewed spec without a verdict", () => {
    assert.throws(() => applyVerdicts(collected(), []), VerdictError);
  });

  it("refuses to clear a finding the script established", () => {
    assert.throws(
      () =>
        applyVerdicts(collected({ deterministic: [STALE_USERDATA] }), [
          { key: REVIEWED, status: "in sync" },
        ]),
      /cannot be cleared/,
    );
  });

  it("refuses findings on a spec marked in sync", () => {
    assert.throws(
      () => applyVerdicts(collected(), [{ key: REVIEWED, status: "in sync", findings: ["x"] }]),
      /use "out of sync"/,
    );
  });

  it("refuses an unknown status", () => {
    assert.throws(
      () => applyVerdicts(collected(), [{ key: REVIEWED, status: "done" }]),
      /Unknown status/,
    );
  });

  it("refuses a verdict for a spec it did not collect", () => {
    assert.throws(
      () => applyVerdicts(collected(), [{ key: "nope.spec.ts", status: "in sync" }]),
      /unknown spec/,
    );
  });
});

describe("jsonDifferences", () => {
  it("ignores key order and names the paths that differ", () => {
    assert.deepEqual(jsonDifferences({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 4 }, a: 1 }), [
      "b.c",
    ]);
  });

  it("reports keys present on one side only", () => {
    assert.deepEqual(jsonDifferences({ a: 1 }, { a: 1, b: 2 }), ["b"]);
  });
});
