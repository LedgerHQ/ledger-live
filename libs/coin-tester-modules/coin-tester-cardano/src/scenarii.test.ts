import { safeExecuteScenario } from "./helpers";
import { scenarioCardano } from "./scenarii/cardano";
import { scenarioCardanoToken } from "./scenarii/cardanoToken";
import { scenarioCardanoYaci } from "./scenarii/cardanoYaci";
import { scenarioCardanoTokenYaci } from "./scenarii/cardanoTokenYaci";
import { scenarioCardanoVoteYaci } from "./scenarii/cardanoVoteYaci";

jest.setTimeout(900_000);

describe("Cardano Deterministic Tester", () => {
  // Mock backend (MSW): pool delegation runs here only.
  it("scenario Cardano", () => safeExecuteScenario(scenarioCardano));
  it("scenario Cardano native token", () => safeExecuteScenario(scenarioCardanoToken));

  it("scenario Cardano native sends (Yaci)", () => safeExecuteScenario(scenarioCardanoYaci));
  it("scenario Cardano native token send (Yaci)", () =>
    safeExecuteScenario(scenarioCardanoTokenYaci));
  it("scenario Cardano vote delegation (Yaci)", () =>
    safeExecuteScenario(scenarioCardanoVoteYaci, { strategy: "legacy" }));
});
