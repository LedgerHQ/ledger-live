import { setEnv } from "@shared/env";
import {
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";

async function loadRootReducerWithPlaywrightRun() {
  setEnv("PLAYWRIGHT_RUN", true);
  let reducer: typeof import("../index").default | undefined;
  await jest.isolateModulesAsync(async () => {
    reducer = (await import("../index")).default;
  });
  if (!reducer) throw new Error("root reducer not loaded");
  return reducer;
}

describe("lastAction under PLAYWRIGHT_RUN", () => {
  afterEach(() => {
    setEnv("PLAYWRIGHT_RUN", false);
  });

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
