/** Whether the run's test filter selects `@smoke`, split as e2e/tooling/filter/selectSpecs.mjs splits it. */
export const isSmokeRun = (testFilter = process.env.INPUTS_TEST_FILTER ?? ""): boolean =>
  testFilter
    .toLowerCase()
    .split(/[\s,|]+/)
    .includes("@smoke");
