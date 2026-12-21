export const SKIP_SYNC_LABEL = "skip-sync-check";

export const MONITORED_WORKFLOWS = [
  ".github/workflows/build-and-test-pr.yml",
  ".github/workflows/danger.yml",
];

export type WorkflowBlobs = {
  path: string;
  atMergeBase: string | null;
  atBase: string | null;
};

export function findStaleWorkflows(blobs: WorkflowBlobs[], prFiles: string[]): string[] {
  const changedByPr = new Set(prFiles);
  return blobs
    .filter(({ path, atMergeBase, atBase }) => atMergeBase !== atBase && !changedByPr.has(path))
    .map(({ path }) => path)
    .sort();
}

export function workflowSyncMessage(stale: string[], skipped: boolean): string {
  const files = stale.map(path => `\`${path}\``).join(", ");
  const intro = `❌ ${files} changed on \`develop\` after this branch was created. Pull request CI runs this branch's copy, which can fail to start or run outdated jobs.`;
  return skipped
    ? `${intro} Not enforced: the PR has the \`${SKIP_SYNC_LABEL}\` label.`
    : `${intro} Rebase on \`develop\`: \`git rebase origin/develop\`.`;
}
