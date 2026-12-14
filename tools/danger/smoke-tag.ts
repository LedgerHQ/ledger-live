export const SMOKE_LABEL = "smoke-tag";
export const SMOKE_APPROVED_LABEL = "smoke-approved";

const E2E_FILE = /^e2e\/.+\.(?:ts|tsx)$/;
const SMOKE_TAG = /@smoke\b/;

export type DiffChange = { type: string; content: string; ln?: number };
export type StructuredDiff = { chunks: { changes: DiffChange[] }[] } | null;
export type FileDiff = { path: string; diff: StructuredDiff };
export type SmokeTagHit = { path: string; line: number };

export function isE2eFile(path: string): boolean {
  return E2E_FILE.test(path);
}

function changedRegions(changes: DiffChange[]): DiffChange[][] {
  const regions: DiffChange[][] = [];
  let current: DiffChange[] = [];
  for (const change of changes) {
    if (change.type === "normal") {
      if (current.length) regions.push(current);
      current = [];
    } else {
      current.push(change);
    }
  }
  if (current.length) regions.push(current);
  return regions;
}

// A line edited in place shows up as one removed and one added line in the same small region.
// A larger region can span several tests, where a removed tag and an added one are not the
// same tag, so there every added tag is reported
const MAX_EDIT_REGION = 6;

function smokeTagsAddedIn(region: DiffChange[]): number[] {
  const added = region
    .filter(c => c.type === "add" && c.ln !== undefined && SMOKE_TAG.test(c.content))
    .map(c => c.ln as number);
  if (region.length > MAX_EDIT_REGION) return added;
  const removed = region.filter(c => c.type === "del" && SMOKE_TAG.test(c.content)).length;
  return added.slice(removed);
}

export function findAddedSmokeTags(diffs: FileDiff[]): SmokeTagHit[] {
  return diffs.flatMap(({ path, diff }) =>
    !isE2eFile(path) || !diff
      ? []
      : diff.chunks
          .flatMap(chunk => changedRegions(chunk.changes))
          .flatMap(smokeTagsAddedIn)
          .map(line => ({ path, line })),
  );
}

export function smokeTagMessage(hits: SmokeTagHit[], approved: boolean): string {
  const where = hits.map(({ path, line }) => `\`${path}:${line}\``).join(", ");
  const intro = `⚠️ This PR adds the \`@smoke\` tag (${where}). A \`@smoke\` test runs on every PR, so adding the tag adds that test to the CI time and flakiness risk of every PR.`;
  return approved
    ? `${intro} Approved with the \`${SMOKE_APPROVED_LABEL}\` label.`
    : `${intro} Is it really needed, and was it discussed with QA? QAA must validate it: add the \`${SMOKE_APPROVED_LABEL}\` label once they agree.`;
}
