// Fails on each `PROBLEMS` kind found in the legacy-ui waivers.
// Rationale: support/lint/README.md#legacy-ui.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as ts from "@typescript/native/ast";
import { API } from "@typescript/native/sync";

import { globToRegExp, isInFolderWaiver, isLegacyModule, repoPath } from "./legacy-ui.mts";
import {
  FILE_WAIVERS,
  FOLDER_WAIVERS,
  WAIVER_DATA,
  WAIVERS_FILE,
  parseWaiverData,
  type WaiverData,
} from "./legacy-ui-waivers.mts";
import { isSpecifierCall } from "./specifier-calls.js";

const RULE = "legacy-ui/no-legacy-import";
const RULE_PREFIX = "legacy-ui/";
const SUPPRESSIONS_FILE = "oxlint-suppressions.json";
const SKIPPED_FOLDERS = new Set(["node_modules", ".git"]);

/** What the check fails on, by problem kind: each builds the line after `path: `. */
export const PROBLEMS = {
  unsorted: () => "out of order, keep the file waivers sorted",
  emptyFolderGlob: () => "the folder waiver matches no file, delete its entry",
  outsideApps: () => "not in a checked app",
  missingFile: () => "the file does not exist, delete its entry",
  coveredByFolder: () => "a folder waiver already covers it, delete its entry",
  noLegacyImport: () => "no longer imports a legacy UI module, delete its entry",
  suppressed: (suppressionsFile: string) =>
    `${suppressionsFile} suppresses a legacy-ui rule, remove it and use Lumen`,
  inlineDisable: () => "an inline disable silences a legacy-ui rule, remove it and use Lumen",
  added: (base: string) => `not waived at ${base}, new code never gets a waiver: use Lumen`,
  baseUnreadable: () => "cannot fetch this base commit, so added waivers cannot be checked",
};

const SOURCE = /\.[cm]?[jt]sx?$/;
const DISABLE_DIRECTIVE = /^\s*(?:eslint|oxlint)-disable(-next-line|-line)?(?=\s|$)([\s\S]*)$/;
const EXPLANATION = /\s--(?:\s|$)/;

let api: API | undefined;

function parse(file: string, text: string): ts.SourceFile {
  if (!api) {
    const started = new API({ cwd: process.cwd() });
    process.once("exit", () => started.close());
    api = started;
  }
  const retained = api.createSourceFile(file, text);
  retained.dispose();
  return retained.sourceFile;
}

export interface CheckInput {
  /** The folder the waiver keys are relative to. */
  repoRoot: string;
  fileWaivers: Record<string, string>;
  folderWaivers: Record<string, string>;
  /** Each checked app's posix path from the repo root, with its legacy modules. */
  apps: Record<string, string[]>;
}

/**
 * The specifiers of the nodes `no-legacy-import` checks in the absolute `file`: import and `export ... from`
 * declarations, `import()`, `import("...")` types, `import x = require()` and the specifier calls.
 */
function importSpecifiers(file: string): string[] {
  const source = parse(file, fs.readFileSync(file, "utf8"));
  return importsOf(source).map(({ specifier }) => specifier);
}

/** Each specifier `no-legacy-import` checks in `source`, with the line its node starts on, from 1. */
function importsOf(source: ts.SourceFile): { specifier: string; line: number }[] {
  const imports: { specifier: string; line: number }[] = [];
  function visit(node: ts.Node) {
    if (node.flags & ts.NodeFlags.Reparsed) return;
    const specifier = specifierOf(node);
    if (
      specifier &&
      (ts.isStringLiteral(specifier) || ts.isNoSubstitutionTemplateLiteral(specifier))
    ) {
      const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
      imports.push({ specifier: specifier.text, line });
    }
    node.forEachChild(visit);
  }
  visit(source);
  return imports;
}

/** The specifier node, when `node` takes one. */
function specifierOf(node: ts.Node): ts.Node | undefined {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier;
  if (ts.isExternalModuleReference(node)) return node.expression;
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
    return node.argument.literal;
  }
  if (ts.isCallExpression(node) && isSpecifierCall(estreeCallee(node))) return node.arguments[0];
  return undefined;
}

/**
 * The call's callee in the ESTree shape `isSpecifierCall` reads, with `import()` read as a `require()`.
 */
function estreeCallee(call: ts.CallExpression): Parameters<typeof isSpecifierCall>[0] {
  const callee = call.expression;
  if (callee.kind === ts.SyntaxKind.ImportKeyword) {
    return { callee: { type: "Identifier", name: "require" } };
  }
  if (ts.isIdentifier(callee)) return { callee: { type: "Identifier", name: callee.text } };
  if (
    ts.isPropertyAccessExpression(callee) &&
    ts.isIdentifier(callee.expression) &&
    ts.isIdentifier(callee.name)
  ) {
    return {
      callee: {
        type: "MemberExpression",
        object: { type: "Identifier", name: callee.expression.text },
        property: { type: "Identifier", name: callee.name.text },
      },
    };
  }
  return { callee: undefined };
}

/** Whether `glob`, a posix glob from the absolute folder `root`, matches at least one file. */
function globMatchesAFile(root: string, glob: string): boolean {
  const segments = glob.split("/");
  const firstWildcard = segments.findIndex(segment => /[*?]/.test(segment));
  if (firstWildcard === -1)
    return fs.statSync(path.join(root, glob), { throwIfNoEntry: false })?.isFile() ?? false;
  const regExp = globToRegExp(glob);
  const stack = [path.join(root, ...segments.slice(0, firstWildcard))];
  while (stack.length > 0) {
    const dir = stack.pop() as string;
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory() && !SKIPPED_FOLDERS.has(entry.name)) stack.push(full);
      else if (entry.isFile() && regExp.test(repoPath(root, full))) return true;
    }
  }
  return false;
}

/** One line per problem, `path: what`. */
export function findProblems({ repoRoot, fileWaivers, folderWaivers, apps }: CheckInput): string[] {
  const problems: string[] = [];
  const files = Object.keys(fileWaivers);
  const firstUnsorted = files.findIndex((file, index) => index > 0 && file < files[index - 1]);
  if (firstUnsorted !== -1) {
    problems.push(`${files[firstUnsorted]}: ${PROBLEMS.unsorted()}`);
  }

  for (const glob of Object.keys(folderWaivers)) {
    if (!globMatchesAFile(repoRoot, glob)) {
      problems.push(`${glob}: ${PROBLEMS.emptyFolderGlob()}`);
    }
  }

  for (const file of files) {
    const app = Object.keys(apps).find(dir => file.startsWith(`${dir}/`));
    const full = path.join(repoRoot, file);
    if (app === undefined) {
      problems.push(`${file}: ${PROBLEMS.outsideApps()}`);
    } else if (!fs.existsSync(full)) {
      problems.push(`${file}: ${PROBLEMS.missingFile()}`);
    } else if (isInFolderWaiver(file, folderWaivers)) {
      problems.push(`${file}: ${PROBLEMS.coveredByFolder()}`);
    } else if (!importSpecifiers(full).some(s => isLegacyModule(s, full, apps[app]))) {
      problems.push(`${file}: ${PROBLEMS.noLegacyImport()}`);
    }
  }
  return [
    ...problems,
    ...suppressedFiles(repoRoot, Object.keys(apps)),
    ...inlineDisables({ repoRoot, fileWaivers, folderWaivers, apps }),
  ];
}

/** The source files below the absolute folder `dir`, outside `node_modules` and dot folders. */
function* sourceFiles(dir: string): Generator<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIPPED_FOLDERS.has(entry.name) || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(full);
    else if (entry.isFile() && SOURCE.test(entry.name)) yield full;
  }
}

/**
 * Every comment of a parsed file, so a comment marker inside a string, a template or JSX text is none.
 * A comment sits in the trivia before some token: TypeScript splits that trivia into the trailing
 * comments of the line and the leading comments after it, so both halves are read.
 */
function commentRanges(sourceFile: ts.SourceFile): ts.CommentRange[] {
  const { text } = sourceFile;
  const ranges = new Map<number, ts.CommentRange>();
  function visit(node: ts.Node) {
    const children = node.getChildren(sourceFile);
    if (children.length > 0) {
      for (const child of children) visit(child);
      return;
    }
    if (node.kind === ts.SyntaxKind.JsxText) return;
    const start = node.getFullStart();
    for (const range of [
      ...(ts.getTrailingCommentRanges(text, start) ?? []),
      ...(ts.getLeadingCommentRanges(text, start) ?? []),
    ]) {
      ranges.set(range.pos, range);
    }
  }
  visit(sourceFile);
  return [...ranges.values()];
}

interface DisableDirective {
  /** The lines it silences: from its own line on, its own line, or the line after it. */
  scope: "file" | "line" | "next-line";
  /** The rules it names, before any `-- explanation`; empty when it silences every rule. */
  rules: string[];
}

/** The disable directive a whole comment holds, `//` or `/* *\/` markers included. */
function disableDirective(comment: string): DisableDirective | null {
  const value = comment.startsWith("//") ? comment.slice(2) : comment.slice(2, -2);
  const directive = DISABLE_DIRECTIVE.exec(value);
  if (!directive) return null;
  const scope = directive[1] === "-line" ? "line" : directive[1] ? "next-line" : "file";
  const rules = directive[2]
    .split(EXPLANATION)[0]
    .split(/[\s,]+/)
    .filter(Boolean);
  return { scope, rules };
}

/**
 * The lines a legacy-ui rule can report in `source`: each import of a legacy module, and each JSX element
 * reached through a namespace import of one (`<UI.Flex />`), which `no-banned-component` reports on the
 * element rather than on the import.
 */
function legacyUseLines(source: ts.SourceFile, isLegacy: (specifier: string) => boolean): number[] {
  const lines = importsOf(source)
    .filter(({ specifier }) => isLegacy(specifier))
    .map(({ line }) => line);
  const namespaces = new Set<string>();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const bindings = statement.importClause?.namedBindings;
    if (
      bindings &&
      ts.isNamespaceImport(bindings) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      isLegacy(statement.moduleSpecifier.text)
    ) {
      namespaces.add(bindings.name.text);
    }
  }
  if (namespaces.size === 0) return lines;
  function rootName(tag: ts.JsxTagNameExpression): string | undefined {
    if (!ts.isPropertyAccessExpression(tag)) return undefined;
    let expression: ts.Expression = tag;
    while (ts.isPropertyAccessExpression(expression)) expression = expression.expression;
    return ts.isIdentifier(expression) ? expression.text : undefined;
  }
  function visit(node: ts.Node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const root = rootName(node.tagName);
      if (root !== undefined && namespaces.has(root)) {
        lines.push(source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1);
      }
    }
    node.forEachChild(visit);
  }
  visit(source);
  return lines;
}

/** Whether a rule-less directive spanning `start` to `end` silences `line`. */
function silences({ scope }: DisableDirective, start: number, end: number, line: number): boolean {
  if (scope === "file") return line >= start;
  if (scope === "line") return line === start;
  return line === end + 1;
}

/**
 * One line per inline disable that silences a legacy-ui rule, `path:line: what`: one naming a legacy-ui rule
 * anywhere, or one naming no rule over a legacy import of a file outside the folder waivers. Either would let
 * that file import a legacy module, or a file waiver's file hide a banned component from `no-banned-component`.
 */
function inlineDisables({ repoRoot, folderWaivers, apps }: CheckInput): string[] {
  const problems: string[] = [];
  for (const [appDir, modules] of Object.entries(apps)) {
    const root = path.join(repoRoot, appDir);
    if (!fs.existsSync(root)) continue;
    for (const file of sourceFiles(root)) {
      const text = fs.readFileSync(file, "utf8");
      if (!text.includes("-disable")) continue;
      const key = repoPath(repoRoot, file);
      const folderWaived = isInFolderWaiver(key, folderWaivers);
      const sourceFile = parse(file, text);
      let legacyLines: number[] | undefined;
      for (const { pos, end } of commentRanges(sourceFile)) {
        const directive = disableDirective(text.slice(pos, end));
        if (!directive) continue;
        const start = sourceFile.getLineAndCharacterOfPosition(pos).line + 1;
        const last = sourceFile.getLineAndCharacterOfPosition(end).line + 1;
        if (directive.rules.length === 0) {
          if (folderWaived) continue;
          legacyLines ??= legacyUseLines(sourceFile, specifier =>
            isLegacyModule(specifier, file, modules),
          );
          if (!legacyLines.some(line => silences(directive, start, last, line))) continue;
        } else if (!directive.rules.some(rule => rule.startsWith(RULE_PREFIX))) continue;
        problems.push(`${key}:${start}: ${PROBLEMS.inlineDisable()}`);
      }
    }
  }
  return problems;
}

/**
 * One line per file whose suppressions hold a legacy-ui rule. The waivers replace oxlint's baseline for this
 * plugin: `oxlint --suppress-all` must not hide a new import.
 */
function suppressedFiles(repoRoot: string, appDirs: string[]): string[] {
  const problems: string[] = [];
  for (const appDir of appDirs) {
    const file = path.join(repoRoot, appDir, SUPPRESSIONS_FILE);
    if (!fs.existsSync(file)) continue;
    const suppressions: Record<string, Record<string, unknown>> = JSON.parse(
      fs.readFileSync(file, "utf8"),
    );
    for (const [suppressed, rules] of Object.entries(suppressions)) {
      if (Object.keys(rules).some(rule => rule.startsWith(RULE_PREFIX))) {
        problems.push(
          `${appDir}/${suppressed}: ${PROBLEMS.suppressed(`${appDir}/${SUPPRESSIONS_FILE}`)}`,
        );
      }
    }
  }
  return problems;
}

/**
 * One line per file or folder entry of `current` missing from `base`, the waivers of the branch's base:
 * no team reviews `legacy-ui-waivers.json`, so this keeps the list from growing.
 */
export function addedWaivers(base: WaiverData, current: WaiverData, baseName: string): string[] {
  const baseFiles = new Set(base.files);
  return [
    ...current.files.filter(file => !baseFiles.has(file)),
    ...Object.keys(current.folders).filter(glob => !Object.hasOwn(base.folders, glob)),
  ].map(entry => `${entry}: ${PROBLEMS.added(baseName)}`);
}

function fetchIfMissing(repoRoot: string, commit: string): void {
  try {
    git(repoRoot, ["cat-file", "-e", `${commit}^{commit}`]);
  } catch {
    git(repoRoot, ["fetch", "--no-tags", "--depth=1", "origin", commit]);
  }
}

function git(repoRoot: string, args: string[]): string {
  return execFileSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
}

/**
 * The waivers at the branch's base: `LEGACY_UI_WAIVERS_BASE` (CI passes the PR's base commit, fetched here
 * when the shallow checkout lacks it), else the merge-base with `origin/develop`. A string says why none
 * could be read.
 */
function baseWaivers(
  repoRoot: string,
): { base: string; data: WaiverData } | { problem: string } | string {
  let base = process.env.LEGACY_UI_WAIVERS_BASE;
  if (base) {
    try {
      fetchIfMissing(repoRoot, base);
    } catch {
      return { problem: `${base}: ${PROBLEMS.baseUnreadable()}` };
    }
  }
  try {
    base ||= git(repoRoot, ["merge-base", "HEAD", "origin/develop"]).trim();
  } catch {
    return "no LEGACY_UI_WAIVERS_BASE and no merge-base with origin/develop";
  }
  try {
    return { base, data: parseWaiverData(git(repoRoot, ["show", `${base}:${WAIVERS_FILE}`])) };
  } catch {
    return `no readable ${WAIVERS_FILE} at ${base}`;
  }
}

/** The legacy modules the oxlint config of `appDir`, a posix path from the repo root, passes to the rule. */
async function appModules(repoRoot: string, appDir: string): Promise<string[]> {
  const configFile = path.join(repoRoot, appDir, "oxlint.config.mts");
  const { default: config } = await import(pathToFileURL(configFile).href);
  const modules: unknown = config.rules?.[RULE]?.[1]?.modules;
  if (!Array.isArray(modules)) throw new Error(`${configFile} does not turn ${RULE} on`);
  return modules;
}

/** `appDirs` are posix paths from the current folder, the repo root. */
async function main(appDirs: string[]): Promise<number> {
  const repoRoot = process.cwd();
  const apps: Record<string, string[]> = {};
  for (const appDir of appDirs) apps[appDir] = await appModules(repoRoot, appDir);

  const problems = findProblems({
    repoRoot,
    fileWaivers: FILE_WAIVERS,
    folderWaivers: FOLDER_WAIVERS,
    apps,
  });
  const base = baseWaivers(repoRoot);
  if (typeof base === "string") {
    console.warn(`Skipped the comparison with the base waivers: ${base}.`);
  } else if ("problem" in base) {
    problems.push(base.problem);
  } else {
    problems.push(...addedWaivers(base.data, WAIVER_DATA, base.base));
  }
  if (problems.length === 0) return 0;

  console.error(
    `Stale or added legacy-ui waivers in ${WAIVERS_FILE}. See support/lint/README.md#legacy-ui\n\n` +
      problems.join("\n"),
  );
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
