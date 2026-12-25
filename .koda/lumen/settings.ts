/** This repo's settings for the generic Lumen upgrade plan (`.koda/plans/lumen-upgrade.ts`). */
export const settings = {
  baseBranch: "develop",
  branchPrefix: "chore/lumen-upgrade",
  commitMessage: "chore(lumen): upgrade Lumen to latest",
  /** Added to the PR on top of Cairn's `cairn` label. */
  labels: [],
  draftPullRequest: true,
  agentGuidance:
    "Follow AGENTS.md and the skills it points to. Do not add or edit files in .changeset/: the run generates the PR's changeset from the commit.",
  /** Updates the lockfile and installs after the bump. */
  relockCommand: "pnpm install --no-frozen-lockfile",
  verifyCommand: "bash .koda/lumen/lint-changed.sh",
  /** Runs after the bump, before the migrations. Empty to skip. */
  afterBumpCommand: "bash .koda/lumen/pod-lockfile.sh",
  /** Runs after the commit; what it changes is committed too. Empty to skip. */
  afterCommitCommand: 'node .koda/lumen/changeset.mjs origin/develop "Upgrade Lumen to latest"',
};
