export type BootMocks = { kind: "launch-rules"; rules: unknown } | { kind: "smoke-handlers" };

/** The bundle preset comes from the E2E_HTTP_MOCKS env var of the e2e:bundle Nx target. A launch argument wins over it. */
export function selectBootMocks(
  launchRules: unknown,
  preset: string | undefined,
): BootMocks | undefined {
  if (launchRules !== undefined) return { kind: "launch-rules", rules: launchRules };
  if (preset === undefined || preset === "") return undefined;
  if (preset === "smoke") return { kind: "smoke-handlers" };
  throw new Error(`httpMocks: unknown bundle preset "${preset}"`);
}
