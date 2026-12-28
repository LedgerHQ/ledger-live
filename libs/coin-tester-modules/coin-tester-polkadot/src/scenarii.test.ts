import console from "console";
import { executeScenario } from "@ledgerhq/coin-tester/main";
import { AssetHubScenario } from "./scenarii/AssetHub";
import { PolkadotScenario } from "./scenarii/Polkadot";

global.console = console;
jest.setTimeout(600_000);

describe.each([["legacy"], ["generic-adapter"]] as const)(
  "Polkadot Deterministic Tester (%s strategy)",
  strategy => {
    it("scenario AssetHub", async () => {
      try {
        await executeScenario(AssetHubScenario, strategy);
      } catch (e) {
        if (e != "done") throw e;
      }
    });

    it("scenario Polkadot", async () => {
      try {
        await executeScenario(PolkadotScenario, strategy);
      } catch (e) {
        if (e != "done") throw e;
      }
    });
  },
);
