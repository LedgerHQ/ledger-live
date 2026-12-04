import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { isScannedFile } from "./files.ts";
import { RECIPES } from "./recipes.ts";
import { transform } from "./transform.ts";
import type { FileReport, RecipeId } from "./types.ts";

const SKIPPED_DIRECTORIES = new Set(["node_modules", ".git"]);

const USAGE =
  "Usage: pnpm --filter @tools/legacy-ui-codemod codemod -- --recipe <id> [--recipe <id>] [--write] <paths>\n" +
  `Recipes: ${Object.keys(RECIPES).join(", ")}\n`;

function isRecipeId(value: string): value is RecipeId {
  return Object.hasOwn(RECIPES, value);
}

function sourceFilesOf(target: string): string[] {
  const stat = fs.statSync(target);
  if (stat.isFile()) return isScannedFile(target) ? [target] : [];
  return fs
    .readdirSync(target, { withFileTypes: true })
    .filter(entry => !SKIPPED_DIRECTORIES.has(entry.name))
    .flatMap(entry => sourceFilesOf(path.join(target, entry.name)))
    .sort();
}

function formatReport(report: FileReport): string[] {
  return [
    ...report.converted.map(entry => `  ${entry.line}  converted  ${entry.row}`),
    ...report.leftInPlace.map(
      entry =>
        `  ${entry.line}  ${entry.component}  ${entry.prop}  ${entry.reason}  ${entry.action}`,
    ),
  ];
}

function main(): number {
  // `pnpm run codemod -- <args>` can hand the separator on to the script.
  const argv = process.argv.slice(2);
  const args = argv[0] === "--" ? argv.slice(1) : argv;

  let parsed: ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: true }>>;
  try {
    parsed = parseArgs({ args, options: OPTIONS, allowPositionals: true });
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n${USAGE}`);
    return 2;
  }

  const recipes = parsed.values.recipe ?? [];
  const unknown = recipes.filter(recipe => !isRecipeId(recipe));
  if (recipes.length === 0 || unknown.length > 0 || parsed.positionals.length === 0) {
    const problem =
      unknown.length > 0
        ? `Unknown recipe: ${unknown.join(", ")}`
        : recipes.length === 0
          ? "At least one --recipe is required."
          : "At least one path is required.";
    process.stderr.write(`${problem}\n${USAGE}`);
    return 2;
  }
  const recipeIds = recipes.filter(isRecipeId);

  const root = process.env.INIT_CWD ?? process.cwd();
  const files = parsed.positionals.flatMap(target => sourceFilesOf(path.resolve(root, target)));
  const write = parsed.values.write === true;

  const totals = new Map<string, number>();
  let converted = 0;
  let changed = 0;
  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    const result = transform(source, { recipes: recipeIds, fileName: file });
    const lines = formatReport(result.report);
    if (lines.length > 0)
      process.stdout.write(`${path.relative(root, file)}\n${lines.join("\n")}\n`);

    converted += result.report.converted.length;
    for (const entry of result.report.leftInPlace) {
      totals.set(entry.reason, (totals.get(entry.reason) ?? 0) + 1);
    }
    if (result.code !== source) {
      changed++;
      if (write) fs.writeFileSync(file, result.code);
    }
  }

  const left = [...totals].sort(([a], [b]) => a.localeCompare(b));
  process.stdout.write(
    `\n${write ? "Written" : "Dry run"}: ${files.length} files scanned, ${changed} ${write ? "changed" : "would change"}, ${converted} elements converted\n` +
      `Left in place: ${left.reduce((sum, [, count]) => sum + count, 0)}\n` +
      left.map(([reason, count]) => `  ${reason}: ${count}\n`).join(""),
  );
  return 0;
}

const OPTIONS = {
  recipe: { type: "string", multiple: true },
  write: { type: "boolean" },
} as const;

process.exitCode = main();
