import {
  CODEOWNERS_FILE,
  addedRules,
  codeownersFirstMessage,
  findNewPackageDirs,
  findOwnershipViolations,
  findUnownedPackages,
  parseRules,
  unownedMessage,
  type NewPackage,
} from "../codeowners-first.ts";

const fileAt = (path: string, ref: string): Promise<string> =>
  danger.github.utils.fileContents(path, danger.github.pr.base.repo.full_name, ref);

async function packageName(path: string, ref: string): Promise<string | undefined> {
  try {
    return JSON.parse(await fileAt(path, ref)).name;
  } catch {
    return undefined;
  }
}

async function validateCodeownersFirst() {
  const created: string[] = danger.git.created_files;
  const dirs = findNewPackageDirs(created);
  if (!dirs.length) return;

  const headRef = danger.github.pr.head.sha;
  const baseRef = danger.github.pr.base.sha;
  const deletedNames = new Set(
    await Promise.all(
      danger.git.deleted_files
        .filter((path: string) => path.endsWith("/package.json"))
        .map((path: string) => packageName(path, baseRef)),
    ),
  );
  const packages: NewPackage[] = (
    await Promise.all(
      dirs.map(async dir => ({ dir, name: await packageName(`${dir}/package.json`, headRef) })),
    )
  ).filter(pkg => !pkg.name || !deletedNames.has(pkg.name));

  if (!packages.length) return;

  const unowned = findUnownedPackages(
    packages,
    created,
    parseRules(await fileAt(CODEOWNERS_FILE, baseRef)),
  );
  if (unowned.length) fail(unownedMessage(unowned));

  const modified: string[] = danger.git.modified_files;
  if (!modified.includes(CODEOWNERS_FILE)) return;
  const added = addedRules(await danger.git.structuredDiffForFile(CODEOWNERS_FILE));
  const violations = findOwnershipViolations(packages, [...created, ...modified], added);
  if (violations.length) fail(codeownersFirstMessage(violations));
}

export default validateCodeownersFirst;
