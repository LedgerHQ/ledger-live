import type { HttpMockRule } from "@ledgerhq/live-e2e-shared/bridge/types";

/** Rule sets a bundle can carry, chosen at build time with the E2E_HTTP_MOCKS env var of the e2e:bundle Nx target. */
const BUNDLE_PRESETS: Record<string, HttpMockRule[]> = {
  observe: [],
};

/** A launch argument wins over the bundle preset. Returns undefined when neither asks for mocks. */
export function selectBootRules(launchRules: unknown, preset: string | undefined): unknown {
  if (launchRules !== undefined) return launchRules;
  if (preset === undefined || preset === "") return undefined;
  const rules = BUNDLE_PRESETS[preset];
  if (!rules) throw new Error(`httpMocks: unknown bundle preset "${preset}"`);
  return rules;
}
