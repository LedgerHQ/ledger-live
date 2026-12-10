import type { EnvName } from "@shared/env";

const DEVELOPER_ENVS = new Set<EnvName>([
  "MANAGER_DEV_MODE",
  "PLATFORM_DEBUG",
  "PLATFORM_EXPERIMENTAL_APPS",
  "MOCK_APP_UPDATE",
]);

export type ExperimentalSection = "developer" | "debug";

export function getExperimentalSection(activeEnvs: readonly string[]): ExperimentalSection {
  const hasDeveloperEnv = activeEnvs.some(name => DEVELOPER_ENVS.has(name as EnvName));
  const hasDebugEnv = activeEnvs.some(name => !DEVELOPER_ENVS.has(name as EnvName));
  return hasDebugEnv && !hasDeveloperEnv ? "debug" : "developer";
}
