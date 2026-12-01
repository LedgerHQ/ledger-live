export const SMOKE_LABEL = "smoke-tag";
export const SMOKE_APPROVED_LABEL = "smoke-approved";

const E2E_FILE = /^e2e\/.+\.(?:ts|tsx)$/;
const SMOKE_TAG = /@smoke\b/;

export type AddedLine = { line: number; content: string };
export type FileDiff = { path: string; addedLines: AddedLine[] };
export type SmokeTagHit = { path: string; line: number };

type StructuredDiff = {
  chunks: { changes: { type: string; content: string; ln?: number }[] }[];
} | null;

export function isE2eFile(path: string): boolean {
  return E2E_FILE.test(path);
}

export function addedLinesOf(diff: StructuredDiff): AddedLine[] {
  if (!diff) return [];
  return diff.chunks.flatMap(chunk =>
    chunk.changes
      .filter(change => change.type === "add" && change.ln !== undefined)
      .map(change => ({ line: change.ln as number, content: change.content.replace(/^\+/, "") })),
  );
}

export function findAddedSmokeTags(diffs: FileDiff[]): SmokeTagHit[] {
  return diffs.flatMap(({ path, addedLines }) =>
    isE2eFile(path)
      ? addedLines
          .filter(({ content }) => SMOKE_TAG.test(content))
          .map(({ line }) => ({ path, line }))
      : [],
  );
}

export function smokeTagMessage(hits: SmokeTagHit[], approved: boolean): string {
  const where = hits.map(({ path, line }) => `\`${path}:${line}\``).join(", ");
  const intro = `⚠️ This PR adds the \`@smoke\` tag (${where}). A \`@smoke\` test runs on every PR, so adding the tag adds that test to the CI time and flakiness risk of every PR.`;
  return approved
    ? `${intro} Approved with the \`${SMOKE_APPROVED_LABEL}\` label.`
    : `${intro} Is it really needed, and was it discussed with QA? QAA must validate it: add the \`${SMOKE_APPROVED_LABEL}\` label once they agree.`;
}
