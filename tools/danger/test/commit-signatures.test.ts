import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findUnverifiedCommits } from "../validation/commit-signatures.ts";

const commit = (sha: string, verification?: { verified: boolean; reason?: string }) => ({
  sha,
  commit: { verification },
});

describe("findUnverifiedCommits", () => {
  it("should accept commits verified by GitHub", () => {
    const commits = [commit("a1", { verified: true, reason: "valid" })];

    assert.deepEqual(findUnverifiedCommits(commits), []);
  });

  it("should report commits that GitHub does not verify, with their reason", () => {
    const unsigned = commit("b2", { verified: false, reason: "unsigned" });
    const expired = commit("c3", { verified: false, reason: "expired_key" });

    assert.deepEqual(findUnverifiedCommits([unsigned, expired]), [unsigned, expired]);
  });

  it("should report commits without any verification data", () => {
    const missing = commit("d4");

    assert.deepEqual(findUnverifiedCommits([missing]), [missing]);
  });

  it("should only return the unverified commits of a mixed PR", () => {
    const verified = commit("e5", { verified: true, reason: "valid" });
    const unsigned = commit("f6", { verified: false, reason: "unsigned" });

    assert.deepEqual(findUnverifiedCommits([verified, unsigned]), [unsigned]);
  });

  it("should accept an empty PR", () => {
    assert.deepEqual(findUnverifiedCommits([]), []);
  });
});
