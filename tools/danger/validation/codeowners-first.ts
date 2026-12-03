import {
  CODEOWNERS_FILE,
  addedRules,
  codeownersFirstMessage,
  findNewPackageDirs,
  findOwnershipViolations,
  type NewPackage,
} from "../codeowners-first.ts";

async function packageName(path: string, ref?: string): Promise<string | undefined> {
  try {
    const content: string = await danger.github.utils.fileContents(
      path,
      danger.github.pr.base.repo.full_name,
      ref,
    );
    return JSON.parse(content).name;
  } catch {
    return undefined;
  }
}

async function validateCodeownersFirst() {
  const created: string[] = danger.git.created_files;
  if (!danger.git.modified_files.includes(CODEOWNERS_FILE)) return;

  const dirs = findNewPackageDirs(created);
  if (!dirs.length) return;

  const rules = addedRules(await danger.git.structuredDiffForFile(CODEOWNERS_FILE));
  if (!rules.length) return;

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

  const violations = findOwnershipViolations(packages, created, rules);
  if (violations.length) fail(codeownersFirstMessage(violations));
}

export default validateCodeownersFirst;
