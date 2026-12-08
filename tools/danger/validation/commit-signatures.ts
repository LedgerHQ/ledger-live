import { isMergeConflictsPr } from "../pull-request.ts";

type PullRequestCommit = {
  sha: string;
  commit: {
    verification?: { verified: boolean; reason?: string };
  };
};

export function findUnverifiedCommits(commits: PullRequestCommit[]): PullRequestCommit[] {
  return commits.filter(({ commit }) => commit.verification?.verified !== true);
}

async function validateCommitSignatures() {
  if (isMergeConflictsPr(danger.github.pr.title)) return;

  const unverified = findUnverifiedCommits(danger.github.commits ?? []);

  if (!unverified.length) return;

  unverified.forEach(({ sha, commit }) => {
    const reason = commit.verification?.reason ?? "no signature";
    fail(`Commit \`${shortSha(sha)}\` is not verified (${reason}).`);
  });

  markdown(
    `# ${unverified.length === 1 ? "A commit is" : `${unverified.length} commits are`} not verified\n\n` +
      `Every commit in a PR into \`develop\` must be signed and verified by GitHub.\n\n` +
      `**To fix**, re-sign the commits on your branch and force-push:\n\n` +
      "```bash\n" +
      `git rebase -i origin/${danger.github.pr.base.ref} --exec 'git commit --amend --no-edit -S'\n` +
      "```\n\n" +
      `See [About commit signature verification](https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification).\n\n`,
  );
}

function shortSha(sha: string): string {
  return sha.slice(0, 7);
}

export default validateCommitSignatures;
