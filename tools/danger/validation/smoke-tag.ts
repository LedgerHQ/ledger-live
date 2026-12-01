import {
  SMOKE_APPROVED_LABEL,
  SMOKE_LABEL,
  addedLinesOf,
  findAddedSmokeTags,
  isE2eFile,
  smokeTagMessage,
} from "../smoke-tag.ts";

async function validateSmokeTag() {
  const { owner, repo, number } = danger.github.thisPR;
  const issue = { owner, repo, issue_number: number };
  const labels = new Set(danger.github.issue.labels.map((label: { name: string }) => label.name));
  const paths: string[] = [...danger.git.modified_files, ...danger.git.created_files].filter(
    isE2eFile,
  );

  const diffs = await Promise.all(
    paths.map(async path => ({
      path,
      addedLines: addedLinesOf(await danger.git.structuredDiffForFile(path)),
    })),
  );
  const hits = findAddedSmokeTags(diffs);
  const approved = labels.has(SMOKE_APPROVED_LABEL);

  if (hits.length) {
    const message = smokeTagMessage(hits, approved);
    if (approved) warn(message);
    else fail(message);
  }

  if (hits.length && !labels.has(SMOKE_LABEL)) {
    await danger.github.api.issues.addLabels({ ...issue, labels: [SMOKE_LABEL] });
  } else if (!hits.length && labels.has(SMOKE_LABEL)) {
    await danger.github.api.issues.removeLabel({ ...issue, name: SMOKE_LABEL });
  }
}

export default validateSmokeTag;
