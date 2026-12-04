import { dirname, posix } from "node:path";

export const CODEOWNERS_FILE = "CODEOWNERS";

export type DiffChange = { type: string; content: string; ln?: number };
export type StructuredDiff = { chunks: { changes: DiffChange[] }[] } | null;
export type NewPackage = { dir: string; name?: string };
export type Rule = { line: number; rule: string };
export type OwnershipViolation = { pkg: NewPackage; rules: Rule[] };

const LAYER = /^(?:shared|domain|features)\//;
const IGNORED_DIR = /(?:^|\/)(?:node_modules|__fixtures__|fixtures|__mocks__)\//;

export function findNewPackageDirs(createdFiles: string[]): string[] {
  return createdFiles
    .filter(
      path =>
        LAYER.test(path) && posix.basename(path) === "package.json" && !IGNORED_DIR.test(path),
    )
    .map(dirname);
}

export function parseRules(codeowners: string): Rule[] {
  return codeowners
    .split("\n")
    .map((content, i) => ({ line: i + 1, rule: content.trim() }))
    .filter(({ rule }) => rule && !rule.startsWith("#"));
}

export function addedRules(diff: StructuredDiff): Rule[] {
  if (!diff) return [];
  return diff.chunks
    .flatMap(chunk => chunk.changes)
    .filter(c => c.type === "add" && c.ln !== undefined)
    .map(c => ({ line: c.ln as number, rule: c.content.slice(1).trim() }))
    .filter(({ rule }) => rule && !rule.startsWith("#") && /\s/.test(rule));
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

const filesOf = (pkg: NewPackage, createdFiles: string[]) =>
  createdFiles.filter(f => f.startsWith(`${pkg.dir}/`));

const patternOf = (rule: string) => rule.split(/\s+/)[0];

// The last matching rule wins, and a rule without owners leaves the path unowned
export function ownersOf(rules: Rule[], path: string): string[] {
  const match = [...rules].reverse().find(({ rule }) => patternMatches(patternOf(rule), path));
  return match ? match.rule.split(/\s+/).slice(1) : [];
}

export function findUnownedPackages(
  packages: NewPackage[],
  createdFiles: string[],
  baseRules: Rule[],
): NewPackage[] {
  return packages.filter(pkg =>
    filesOf(pkg, createdFiles).some(file => !ownersOf(baseRules, file).length),
  );
}

export function findOwnershipViolations(
  packages: NewPackage[],
  createdFiles: string[],
  rules: Rule[],
): OwnershipViolation[] {
  return packages
    .map(pkg => {
      const files = filesOf(pkg, createdFiles);
      const covering = rules.filter(({ rule }) =>
        files.some(file => patternMatches(patternOf(rule), file)),
      );
      return { pkg, rules: covering };
    })
    .filter(v => v.rules.length > 0);
}

const labelOf = (pkg: NewPackage) =>
  pkg.name ? `\`${pkg.name}\` (\`${pkg.dir}/\`)` : `\`${pkg.dir}/\``;

const HOW_TO = `GitHub requests reviewers from the \`${CODEOWNERS_FILE}\` of the base branch, so the owning team must be set before its code comes in. Land the \`${CODEOWNERS_FILE}\` rule in its own PR first, with the package \`README.md\` so the rule matches a file, then rebase this one.`;

export function unownedMessage(packages: NewPackage[]): string {
  const list = packages.map(pkg => `- ${labelOf(pkg)}`).join("\n");
  return `❌ This PR creates a package that no \`${CODEOWNERS_FILE}\` rule owns on the base branch:\n\n${list}\n\n${HOW_TO}`;
}

export function codeownersFirstMessage(violations: OwnershipViolation[]): string {
  const list = violations
    .map(({ pkg, rules }) => {
      const lines = rules
        .map(({ line, rule }) => `\`${CODEOWNERS_FILE}:${line}\` \`${rule.replace(/\s+/g, " ")}\``)
        .join(", ");
      return `- ${labelOf(pkg)} — ${lines}`;
    })
    .join("\n");
  return `❌ This PR creates a new package and adds its \`${CODEOWNERS_FILE}\` entry in the same PR:\n\n${list}\n\n${HOW_TO}`;
}
