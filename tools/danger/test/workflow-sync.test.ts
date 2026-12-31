import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findStaleWorkflows, workflowSyncMessage } from "../workflow-sync.ts";

const PR_FLOW = ".github/workflows/build-and-test-pr.yml";
const DANGER = ".github/workflows/danger.yml";

describe("findStaleWorkflows", () => {
  it("reports a monitored workflow that develop changed after the merge base", () => {
    const stale = findStaleWorkflows(
      [
        { path: PR_FLOW, atMergeBase: "a1", atBase: "b2" },
        { path: DANGER, atMergeBase: "c3", atBase: "c3" },
      ],
      ["apps/ledger-live-desktop/src/index.ts"],
    );

    assert.deepEqual(stale, [PR_FLOW]);
  });

  it("ignores a workflow the PR changes itself", () => {
    const stale = findStaleWorkflows(
      [{ path: PR_FLOW, atMergeBase: "a1", atBase: "b2" }],
      [PR_FLOW],
    );

    assert.deepEqual(stale, []);
  });

  it("reports a workflow develop added or deleted", () => {
    const stale = findStaleWorkflows(
      [
        { path: PR_FLOW, atMergeBase: null, atBase: "b2" },
        { path: DANGER, atMergeBase: "c3", atBase: null },
      ],
      [],
    );

    assert.deepEqual(stale, [PR_FLOW, DANGER]);
  });

  it("reports nothing when the branch is in step with develop", () => {
    const stale = findStaleWorkflows([{ path: PR_FLOW, atMergeBase: "a1", atBase: "a1" }], []);

    assert.deepEqual(stale, []);
  });
});

describe("workflowSyncMessage", () => {
  it("asks for a rebase", () => {
    const message = workflowSyncMessage([PR_FLOW], false);

    assert.match(message, /`\.github\/workflows\/build-and-test-pr\.yml`/);
    assert.match(message, /git rebase origin\/develop/);
  });

  it("names the label when the check is skipped", () => {
    const message = workflowSyncMessage([PR_FLOW], true);

    assert.match(message, /`skip-sync-check` label/);
    assert.doesNotMatch(message, /git rebase/);
  });
});
