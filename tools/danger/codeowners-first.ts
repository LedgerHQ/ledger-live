import { dirname, posix } from "node:path";

export const CODEOWNERS_FILE = "CODEOWNERS";

export type DiffChange = { type: string; content: string; ln?: number };
export type StructuredDiff = { chunks: { changes: DiffChange[] }[] } | null;
export type NewPackage = { dir: string; name?: string };
export type OwnershipViolation = { pkg: NewPackage; rules: { line: number; rule: string }[] };

const IGNORED_DIR = /(?:^|\/)(?:node_modules|__fixtures__|fixtures|__mocks__)\//;

export function findNewPackageDirs(createdFiles: string[]): string[] {
  return createdFiles
    .filter(path => posix.basename(path) === "package.json" && !IGNORED_DIR.test(path))
    .map(dirname);
}

export function addedRules(diff: StructuredDiff): { line: number; rule: string }[] {
  if (!diff) return [];
  return diff.chunks
    .flatMap(chunk => chunk.changes)
    .filter(c => c.type === "add" && c.ln !== undefined)
    .map(c => ({ line: c.ln as number, rule: c.content.slice(1).trim() }))
    .filter(({ rule }) => rule && !rule.startsWith("#"));
}

function globToRegex(glob: string): string {
  let out = "";
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === "*" && glob[i + 1] === "*") {
      const slash = glob[i + 2] === "/";
      out += slash ? "(?:.*/)?" : ".*";
      i += slash ? 2 : 1;
    } else if (ch === "*") out += "[^/]*";
    else if (ch === "?") out += "[^/]";
    else out += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return out;
}

// gitignore rules (a slash before the end anchors to the root), except a trailing `/*` owns only direct children
export function patternMatches(pattern: string, path: string): boolean {
  const dirOnly = pattern.endsWith("/");
  const body = pattern.replace(/^\//, "").replace(/\/$/, "");
  const anchored = pattern.startsWith("/") || body.includes("/");
  const prefix = anchored ? "^" : "^(?:.*/)?";
  const childrenOnly = pattern.endsWith("/*");
  const suffix = dirOnly ? "/.*$" : childrenOnly ? "$" : "(?:/.*)?$";
  return new RegExp(prefix + globToRegex(body) + suffix).test(path);
}

export function findOwnershipViolations(
  packages: NewPackage[],
  createdFiles: string[],
  rules: { line: number; rule: string }[],
): OwnershipViolation[] {
  return packages
    .map(pkg => {
      const files = createdFiles.filter(f => f.startsWith(`${pkg.dir}/`));
      const covering = rules.filter(({ rule }) => {
        const pattern = rule.split(/\s+/)[0];
        return files.some(file => patternMatches(pattern, file));
      });
      return { pkg, rules: covering };
    })
    .filter(v => v.rules.length > 0);
}

export function codeownersFirstMessage(violations: OwnershipViolation[]): string {
  const file = CODEOWNERS_FILE;
  const list = violations
    .map(({ pkg, rules }) => {
      const label = pkg.name ? `\`${pkg.name}\` (\`${pkg.dir}/\`)` : `\`${pkg.dir}/\``;
      const lines = rules.map(({ line, rule }) => `\`${file}:${line}\` \`${rule}\``).join(", ");
      return `- ${label} — ${lines}`;
    })
    .join("\n");
  return `❌ This PR creates a new package and adds its \`${file}\` entry in the same PR:\n\n${list}\n\nGitHub requests reviewers from the \`${file}\` of the base branch, so the owning team is not asked to review this new code. Land the \`${file}\` change in its own PR first, then rebase this one.`;
}
