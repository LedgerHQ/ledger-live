import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findAddedSmokeTags, isE2eFile, smokeTagMessage, type DiffChange } from "../smoke-tag.ts";

const SPEC = "e2e/desktop/tests/specs/perps.spec.ts";
const smoke = `      tag: buildTags({ skipLNS: true, extraTags: ["@smoke"] }),`;
const plain = `      tag: buildTags({ skipLNS: true }),`;

const add = (ln: number, content: string): DiffChange => ({
  type: "add",
  ln,
  content: `+${content}`,
});
const del = (content: string): DiffChange => ({ type: "del", content: `-${content}` });
const same = (ln: number, content: string): DiffChange => ({
  type: "normal",
  ln,
  content: ` ${content}`,
});
const diffOf = (path: string, ...changes: DiffChange[]) => ({
  path,
  diff: { chunks: [{ changes }] },
});

describe("findAddedSmokeTags", () => {
  it("reports an added @smoke tag with its line", () => {
    const hits = findAddedSmokeTags([diffOf(SPEC, same(36, "{"), add(37, smoke), add(38, plain))]);

    assert.deepEqual(hits, [{ path: SPEC, line: 37 }]);
  });

  it("reports a tag added to a line that did not have it", () => {
    const hits = findAddedSmokeTags([diffOf(SPEC, del(plain), add(37, smoke))]);

    assert.deepEqual(hits, [{ path: SPEC, line: 37 }]);
  });

  it("ignores editing a line that already contains @smoke", () => {
    const edited = `      tag: buildTags({ skipLNS: false, extraTags: ["@smoke"] }),`;
    const hits = findAddedSmokeTags([diffOf(SPEC, del(smoke), add(37, edited))]);

    assert.deepEqual(hits, []);
  });

  it("ignores a tag line that is only reformatted over several lines", () => {
    const hits = findAddedSmokeTags([
      diffOf(
        SPEC,
        del(smoke),
        add(37, "      tag: buildTags({"),
        add(38, `        extraTags: ["@smoke"],`),
      ),
    ]);

    assert.deepEqual(hits, []);
  });

  it("reports only the extra tag when a region removes one and adds two", () => {
    const hits = findAddedSmokeTags([diffOf(SPEC, del(smoke), add(37, smoke), add(40, smoke))]);

    assert.deepEqual(hits, [{ path: SPEC, line: 40 }]);
  });

  it("reports a tag moved to another test when the region spans several tests", () => {
    const body = (n: number) => del(`      await app.step${n}();`);
    const hits = findAddedSmokeTags([
      diffOf(
        SPEC,
        del(smoke),
        body(1),
        body(2),
        body(3),
        body(4),
        add(30, "test("),
        add(31, smoke),
      ),
    ]);

    assert.deepEqual(hits, [{ path: SPEC, line: 31 }]);
  });

  it("still ignores an in-place edit at the size limit", () => {
    const edited = `      tag: buildTags({ skipLNS: false, extraTags: ["@smoke"] }),`;
    const hits = findAddedSmokeTags([
      diffOf(SPEC, del("a"), del("b"), del("c"), del(smoke), add(1, "a"), add(2, edited)),
    ]);

    assert.deepEqual(hits, []);
  });

  it("treats separate regions of one chunk on their own", () => {
    const hits = findAddedSmokeTags([diffOf(SPEC, del(smoke), same(10, "x"), add(37, smoke))]);

    assert.deepEqual(hits, [{ path: SPEC, line: 37 }]);
  });

  it("ignores removed tags and untagged additions", () => {
    const hits = findAddedSmokeTags([diffOf(SPEC, del(smoke), add(37, plain))]);

    assert.deepEqual(hits, []);
  });

  it("ignores near matches such as @smokeish", () => {
    const hits = findAddedSmokeTags([diffOf(SPEC, add(1, `"@smokeish"`))]);

    assert.deepEqual(hits, []);
  });

  it("reports mobile specs too", () => {
    const hits = findAddedSmokeTags([diffOf("e2e/mobile/tests/specs/send.spec.ts", add(5, smoke))]);

    assert.equal(hits.length, 1);
  });

  it("ignores files outside e2e and files without a diff", () => {
    const hits = findAddedSmokeTags([
      diffOf("docs/e2e.md", add(1, smoke)),
      diffOf("apps/ledger-live-desktop/src/a.ts", add(1, smoke)),
      { path: SPEC, diff: null },
    ]);

    assert.deepEqual(hits, []);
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
  const hits = [{ path: SPEC, line: 37 }];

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
