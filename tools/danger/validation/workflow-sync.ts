import {
  MONITORED_WORKFLOWS,
  SKIP_SYNC_LABEL,
  findStaleWorkflows,
  workflowSyncMessage,
} from "../workflow-sync.ts";

async function validateWorkflowSync() {
  const { owner, repo } = danger.github.thisPR;
  const { head, base } = danger.github.pr;
  const api = danger.github.api;

  const { data: comparison } = await api.repos.compareCommitsWithBasehead({
    owner,
    repo,
    basehead: `${head.sha}...${base.sha}`,
  });
  const mergeBase: string = comparison.merge_base_commit.sha;

  const blobAt = async (path: string, ref: string): Promise<string | null> => {
    try {
      const { data } = await api.repos.getContent({ owner, repo, path, ref });
      return data.sha;
    } catch (error) {
      if ((error as { status?: number }).status === 404) return null;
      throw error;
    }
  };

  const blobs = await Promise.all(
    MONITORED_WORKFLOWS.map(async path => ({
      path,
      atMergeBase: await blobAt(path, mergeBase),
      atBase: await blobAt(path, base.sha),
    })),
  );
  const stale = findStaleWorkflows(blobs, [
    ...danger.git.modified_files,
    ...danger.git.created_files,
    ...danger.git.deleted_files,
  ]);
  if (!stale.length) return;

  const skipped = danger.github.issue.labels.some(
    (label: { name: string }) => label.name === SKIP_SYNC_LABEL,
  );
  const message = workflowSyncMessage(stale, skipped);
  if (skipped) warn(message);
  else fail(message);
}

export default validateWorkflowSync;
