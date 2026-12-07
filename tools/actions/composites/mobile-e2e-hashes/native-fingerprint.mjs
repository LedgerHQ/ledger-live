// Prints "<platform>=<hash>" for each platform argument: the Expo fingerprint used as the e2e native build cache key.
// Usage: node native-fingerprint.mjs <project-root> ios android
// <project-root> is the Expo app, relative to the current directory. Its fingerprint.config.js can export
// `platformIgnorePaths: { <platform>: [glob] }` to leave out, for one platform, sources that only the other one uses.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const [projectRootArg, ...platforms] = process.argv.slice(2);
if (!projectRootArg || platforms.length === 0) {
  console.error("Usage: node native-fingerprint.mjs <project-root> <platform...>");
  process.exit(1);
}
const projectRoot = path.resolve(projectRootArg);

const requireFromProject = createRequire(path.join(projectRoot, "package.json"));
// The fingerprint version that ships with expo, so the hash moves with the expo upgrade.
const { createFingerprintAsync } = createRequire(requireFromProject.resolve("expo/package.json"))(
  "@expo/fingerprint",
);
// Fingerprint ignores a config that fails to load and hashes without it, so load it here first to fail loudly.
const config = requireFromProject("./fingerprint.config.js");
const { platformIgnorePaths = {} } = config;
const appliedReasons = new Set((config.extraSources ?? []).flatMap(source => source.reasons ?? []));

const thisScript = {
  type: "contents",
  id: "nativeFingerprintScript",
  contents: readFileSync(fileURLToPath(import.meta.url), "utf8"),
  reasons: ["nativeFingerprintScript"],
};

for (const platform of platforms) {
  const { hash, sources } = await createFingerprintAsync(projectRoot, {
    platforms: [platform],
    ignorePaths: platformIgnorePaths[platform],
    extraSources: [...(config.extraSources ?? []), thisScript],
  });
  if (
    appliedReasons.size > 0 &&
    !sources.some(source => source.reasons?.some(reason => appliedReasons.has(reason)))
  ) {
    throw new Error("fingerprint.config.js was not applied");
  }
  console.log(`${platform}=${hash}`);
}
