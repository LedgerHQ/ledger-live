import {
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";

// The reducer reads PLAYWRIGHT_RUN once, when it is built.
async function loadRootReducerWithPlaywrightRun() {
  let reducer: typeof import("../index").default | undefined;
  await jest.isolateModulesAsync(async () => {
    jest.doMock("@shared/env", () => {
      const actual = jest.requireActual<typeof import("@shared/env")>("@shared/env");
      return {
        ...actual,
        getEnv: (name: Parameters<typeof actual.getEnv>[0]) =>
          name === "PLAYWRIGHT_RUN" ? true : actual.getEnv(name),
      };
    });
    reducer = (await import("../index")).default;
  });
  if (!reducer) throw new Error("root reducer not loaded");
  return reducer;
}

describe("lastAction under PLAYWRIGHT_RUN", () => {
  it.each([
    importAgentIntentIdentity({ production: mockAgentIntentIdentityRecord() }),
    setAgentIntentIdentityRecord({
      environment: "production",
      record: mockAgentIntentIdentityRecord(),
    }),
  ])("should keep the type of $type and redact its payload", async action => {
    const reducer = await loadRootReducerWithPlaywrightRun();

    const state = reducer(undefined, action);

    expect(state).toHaveProperty("lastAction", { type: action.type, payload: "[redacted]" });
  });

  it("should keep other actions as they are", async () => {
    const reducer = await loadRootReducerWithPlaywrightRun();
    const action = { type: "settings/other", payload: { value: 1 } };

    expect(reducer(undefined, action)).toHaveProperty("lastAction", action);
  });
});
