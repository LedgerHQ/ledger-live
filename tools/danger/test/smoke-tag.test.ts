import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addedLinesOf, findAddedSmokeTags, isE2eFile, smokeTagMessage } from "../smoke-tag.ts";

const smokeLine = { line: 37, content: `      tag: buildTags({ extraTags: ["@smoke"] }),` };
const plainLine = { line: 38, content: `      tag: buildTags({ skipLNS: true }),` };

describe("findAddedSmokeTags", () => {
  it("reports an added @smoke tag in an e2e spec with its line", () => {
    const hits = findAddedSmokeTags([
      { path: "e2e/desktop/tests/specs/perps.spec.ts", addedLines: [plainLine, smokeLine] },
    ]);

    assert.deepEqual(hits, [{ path: "e2e/desktop/tests/specs/perps.spec.ts", line: 37 }]);
  });

  it("reports mobile specs too", () => {
    const hits = findAddedSmokeTags([
      { path: "e2e/mobile/tests/specs/send.spec.ts", addedLines: [smokeLine] },
    ]);

    assert.equal(hits.length, 1);
  });

  it("ignores lines without the tag and tags like @smoke-test", () => {
    const hits = findAddedSmokeTags([
      {
        path: "e2e/desktop/tests/specs/a.spec.ts",
        addedLines: [plainLine, { line: 1, content: `"@smokeish"` }],
      },
    ]);

    assert.deepEqual(hits, []);
  });

  it("ignores files outside e2e", () => {
    const hits = findAddedSmokeTags([
      { path: "docs/e2e.md", addedLines: [smokeLine] },
      { path: "apps/ledger-live-desktop/src/a.ts", addedLines: [smokeLine] },
    ]);

    assert.deepEqual(hits, []);
  });
});

describe("addedLinesOf", () => {
  it("keeps only added lines, strips the diff marker and keeps line numbers", () => {
    const lines = addedLinesOf({
      chunks: [
        {
          changes: [
            { type: "normal", content: " unchanged", ln: 10 },
            { type: "del", content: `-extraTags: ["@smoke"]` },
            { type: "add", content: `+extraTags: ["@smoke"]`, ln: 11 },
          ],
        },
      ],
    });

    assert.deepEqual(lines, [{ line: 11, content: `extraTags: ["@smoke"]` }]);
  });

  it("handles a file without a diff", () => {
    assert.deepEqual(addedLinesOf(null), []);
  });
});

describe("isE2eFile", () => {
  it("matches ts files under e2e only", () => {
    assert.equal(isE2eFile("e2e/desktop/tests/specs/a.spec.ts"), true);
    assert.equal(isE2eFile("e2e/docs/e2e-conventions.md"), false);
    assert.equal(isE2eFile("libs/a.ts"), false);
  });
});

describe("smokeTagMessage", () => {
  const hits = [{ path: "e2e/desktop/tests/specs/perps.spec.ts", line: 37 }];

  it("asks for QAA validation until approved", () => {
    const message = smokeTagMessage(hits, false);

    assert.match(message, /^⚠️/);
    assert.match(message, /runs on every PR/);
    assert.match(message, /discussed with QA/);
    assert.match(message, /`smoke-approved`/);
    assert.match(message, /perps\.spec\.ts:37/);
  });

  it("notes the approval once given", () => {
    assert.match(smokeTagMessage(hits, true), /Approved with the `smoke-approved` label/);
  });
});
