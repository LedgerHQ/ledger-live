import { execFileSync } from "node:child_process";

export function git(repoRoot, args, { allowFailure = false } = {}) {
  try {
    return execFileSync("git", args, {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 64 * 1024 * 1024,
    }).trimEnd();
  } catch (error) {
    if (allowFailure) return null;
    throw error;
  }
}

export function headSha(repoRoot) {
  return git(repoRoot, ["rev-parse", "HEAD"]);
}

export function uncommittedPaths(repoRoot, roots, excluded) {
  const output = git(repoRoot, ["status", "--porcelain", "--untracked-files=all", "--", ...roots]);
  return output
    .split("\n")
    .filter(Boolean)
    .map(line => line.slice(3).split(" -> ").pop())
    .filter(file => !excluded.includes(file));
}

export function isAncestorOfHead(repoRoot, sha) {
  return (
    git(repoRoot, ["merge-base", "--is-ancestor", sha, "HEAD"], { allowFailure: true }) !== null
  );
}

export function changedPathsSince(repoRoot, sha, roots) {
  const tracked = git(repoRoot, ["diff", "--name-only", sha, "--", ...roots]).split("\n");
  const untracked = git(repoRoot, [
    "ls-files",
    "--others",
    "--exclude-standard",
    "--",
    ...roots,
  ]).split("\n");
  return new Set([...tracked, ...untracked].filter(Boolean));
}

const HUNK_HEADER = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

export function changedLineRanges(repoRoot, sha, file) {
  const diff = git(repoRoot, ["diff", "-U0", sha, "--", file]);
  const ranges = [];
  for (const line of diff.split("\n")) {
    const hunk = line.match(HUNK_HEADER);
    if (hunk) {
      const [, oldStart, oldCount = "1", newStart, newCount = "1"] = hunk;
      ranges.push({
        oldStart: Number(oldStart),
        oldCount: Number(oldCount),
        newStart: Number(newStart),
        newCount: Number(newCount),
        lines: [],
      });
    } else if (ranges.length && /^[+-](?![+-]{2} )/.test(line)) {
      ranges.at(-1).lines.push(line.slice(1));
    }
  }
  return ranges;
}

export function fileAtCommit(repoRoot, sha, file) {
  return git(repoRoot, ["show", `${sha}:${file}`], { allowFailure: true });
}

export function deletedAndRenamedSpecs(repoRoot, specsDir) {
  const output = git(repoRoot, [
    "log",
    "--diff-filter=DR",
    "--find-renames",
    "--name-status",
    "--format=",
    "--",
    specsDir,
  ]);
  const deleted = new Set();
  const renamed = new Map();
  for (const line of output.split("\n")) {
    const [status, from, to] = line.split("\t");
    if (!status) continue;
    if (status === "D") deleted.add(from);
    else if (status.startsWith("R") && !renamed.has(from)) renamed.set(from, to);
  }
  return { deleted, renamed };
}
