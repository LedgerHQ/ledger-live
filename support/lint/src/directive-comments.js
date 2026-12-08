// Reads the comments of the source files below a directory, for the checks that fail on an inline
// disable. They run outside oxlint because a directive for the whole file silences the rule's own
// report of it.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

// Loaded only for a file that may hold a directive, so the rest of the tree is read, not parsed.
const require = createRequire(import.meta.url);
/** @type {typeof import("typescript")} */
let ts;

const SOURCE = /\.[cm]?[jt]sx?$/;
const SKIPPED_DIRECTORY = new Set(["node_modules", ".git", "coverage"]);

/**
 * @param {string} comment a whole comment, delimiters included
 * @returns {string} its text without them, as the plugin sees it
 */
function commentValue(comment) {
  return comment.startsWith("//") ? comment.slice(2) : comment.slice(2, -2);
}

const DIRECTIVE = /^\s*(?:oxlint|eslint)-disable(?:-next-line|-line)?(?=\s|$)([\s\S]*)$/;
const EXPLANATION = /\s--(?:\s|$)/;

/**
 * @param {string} value the text of one whole comment, without its delimiters
 * @returns {string[] | null} the rules a disable directive names, empty when it names none, which
 *   disables every rule; `null` when the comment is not a disable directive
 */
export function disabledRules(value) {
  const directive = DIRECTIVE.exec(value);
  if (!directive) return null;
  return directive[1]
    .split(EXPLANATION)[0]
    .split(/[\s,]+/)
    .filter(Boolean);
}

/**
 * @param {string} dir
 * @returns {Generator<string>} the source files below `dir`
 */
function* sourceFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIPPED_DIRECTORY.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(full);
    else if (SOURCE.test(entry.name)) yield full;
  }
}

/**
 * The comments in `trivia`, the text between two tokens, which holds nothing but whitespace and
 * comments, so it needs no context to be read.
 *
 * @param {string} trivia
 * @param {number} offset where `trivia` starts in the file
 * @returns {Generator<{ pos: number, end: number }>}
 */
function* triviaComments(trivia, offset) {
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    /* skipTrivia */ false,
    ts.LanguageVariant.Standard,
    trivia,
  );
  for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
    if (
      token === ts.SyntaxKind.SingleLineCommentTrivia ||
      token === ts.SyntaxKind.MultiLineCommentTrivia
    ) {
      yield { pos: offset + scanner.getTokenStart(), end: offset + scanner.getTokenEnd() };
    }
  }
}

/**
 * The comments of a parsed file, each whole, so one that spans several lines is one comment and a
 * string, a template or JSX text is none. A comment sits in the trivia before some token (the
 * end-of-file token included), so each token's trivia is read on its own. TypeScript's own
 * leading and trailing comment ranges are not used: they split a comment on the same line as
 * code from the one on the next line. JSX text is skipped: it can start with `//` without being
 * a comment.
 *
 * @param {import("typescript").SourceFile} sourceFile
 * @returns {Generator<{ pos: number, end: number }>}
 */
function* commentRanges(sourceFile) {
  /** @param {import("typescript").Node} node */
  function* visit(node) {
    const children = node.getChildren(sourceFile);
    if (children.length > 0) {
      for (const child of children) yield* visit(child);
      return;
    }
    if (node.kind === ts.SyntaxKind.JsxText) return;

    const from = node.getFullStart();
    const to = node.getStart(sourceFile);
    if (to > from) yield* triviaComments(sourceFile.text.slice(from, to), from);
  }

  yield* visit(sourceFile);
}

/**
 * @param {string} dir
 * @param {{ mayHoldDirective(text: string): boolean, isDirective(commentValue: string): boolean }} check
 *   `mayHoldDirective` is a cheap superset of the files worth parsing, `isDirective` decides on one
 *   whole comment, without its delimiters
 * @returns {string[]} `file:line` of each comment `check` accepts below `dir`, the line being where
 *   the comment starts
 */
export function findDirectiveComments(dir, check) {
  const found = [];
  for (const file of sourceFiles(dir)) {
    const text = fs.readFileSync(file, "utf8");
    if (!check.mayHoldDirective(text)) continue;

    ts ??= require("typescript");
    const sourceFile = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
    for (const range of commentRanges(sourceFile)) {
      if (!check.isDirective(commentValue(text.slice(range.pos, range.end)))) continue;
      found.push(`${file}:${sourceFile.getLineAndCharacterOfPosition(range.pos).line + 1}`);
    }
  }
  return found;
}
