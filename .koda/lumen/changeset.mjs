#!/usr/bin/env node
// Usage: node .koda/lumen/changeset.mjs <base> <title>
// Writes the branch's one changeset: packages whose dependencies or source files it changes.
// From the former tools/scripts/renovate-changeset.mjs, which moved to a shared CI workflow.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { jsonDiff } from "nx/src/utils/json-diff.js";

const { loadAll } = createRequire(import.meta.resolve("nx/package.json"))("@zkochan/js-yaml");

const cliRequire = createRequire(import.meta.resolve("@changesets/cli/package.json"));
const humanId = createRequire(cliRequire.resolve("@changesets/write"))("human-id");

const [base, title] = process.argv.slice(2);
if (!base || !title) {
  console.error("Usage: changeset.mjs <base> <title>");
  process.exit(1);
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 30 });
const diffFromBase = (...args) =>
  git("diff", "--name-only", "--no-renames", `${base}...HEAD`, ...args)
    .split("\n")
    .filter(Boolean);
const readPackage = dir => JSON.parse(readFileSync(`${dir}/package.json`, "utf8"));

// pnpm 11 prepends the env lockfile as a first YAML document; the project lockfile is the last one.
const readLockfileAt = revision => loadAll(git("show", `${revision}:pnpm-lock.yaml`)).at(-1);

const changes = jsonDiff(readLockfileAt(base), readLockfileAt("HEAD"));
const importers = new Map();
for (const { path, value } of changes) {
  if (path?.[0] !== "importers" || path.length < 3) continue;
  const [, dir, section, dependency, field] = path;
  const importer = importers.get(dir) ?? { sections: new Set(), updates: new Map() };
  importers.set(dir, importer);
  importer.sections.add(section);
  const version = field === "version" && value.rhs?.replace(/\(.*$/, "");
  if (version && !version.startsWith("link:") && version !== value.lhs?.replace(/\(.*$/, ""))
    importer.updates.set(dependency, version);
}

const bumped = [...importers]
  .filter(([dir]) => dir !== "." && existsSync(`${dir}/package.json`))
  .map(([dir, importer]) => ({
    ...importer,
    bundled: dir.startsWith("apps/"),
    pkg: readPackage(dir),
  }))
  .filter(({ pkg }) => pkg.name && pkg.version)
  // Apps bundle their devDependencies; other packages only ship their runtime deps.
  .filter(({ bundled, sections }) => bundled || [...sections].some(s => s !== "devDependencies"));

const packageDirOf = file => {
  let dir = dirname(file);
  while (dir !== "." && !existsSync(`${dir}/package.json`)) dir = dirname(dir);
  return dir;
};
const migrated = diffFromBase("--", ".", ":(exclude,glob)**/package.json")
  .map(packageDirOf)
  .filter(dir => dir !== "." && !dir.startsWith("support/"))
  .map(readPackage)
  .filter(pkg => pkg.name && pkg.version);

const previousFiles = diffFromBase("--diff-filter=A", "--", ".changeset/*.md");
const previouslyListed = previousFiles.flatMap(file => {
  const [, frontMatter] = readFileSync(file, "utf8").split(/^---$/m);
  return Object.keys(loadAll(frontMatter)[0] ?? {});
});

const released = [
  ...new Set([
    ...bumped.map(({ pkg }) => pkg.name),
    ...migrated.map(pkg => pkg.name),
    ...previouslyListed,
  ]),
].sort((a, b) => a.localeCompare(b));

const file =
  previousFiles.find(path => !path.startsWith(".changeset/lumen-upgrade")) ??
  `.changeset/${humanId({ separator: "-", capitalize: false })}.md`;
previousFiles.forEach(path => rmSync(path));

if (released.length > 0) {
  const header = released.map(name => `"${name}": minor`);
  const details = [
    ...new Set(
      bumped
        .flatMap(({ updates }) => [...updates])
        .map(([d, v]) => `- Updated \`${d}\` to \`${v}\``),
    ),
  ].sort();
  writeFileSync(
    file,
    `---\n${header.join("\n")}\n---\n\n${[title, "", ...details].join("\n").trim()}\n`,
  );
}
console.log(released.length ? `${file}:\n${released.join("\n")}` : "No workspace package changed.");
