import console from "console";
import { executeScenario } from "@ledgerhq/coin-tester/main";
import { scenarioBitcoin } from "./scenarii/bitcoin";
import { scenarioBitcoinGeneric } from "./scenarii/bitcoinGeneric";
import { scenarioBitcoinGenericRbf } from "./scenarii/bitcoinGenericRbf";
import {
  scenarioBitcoinAccountModule,
  scenarioBitcoinAccountModuleSpeculos,
  scenarioBitcoinAccountModuleSpeculosNew,
  scenarioBitcoinAccountModuleSpeculosTaproot,
} from "./scenarii/bitcoinAccountModule";
import { scenarioBitcoinAppBridgeSpeculos } from "./scenarii/bitcoinAppBridge";

global.console = console;
jest.setTimeout(1_000_000);

async function run(execute: () => Promise<void>) {
  try {
    await execute();
  } catch (e) {
    if (e != "done") throw e;
  }
}

describe("Bitcoin Deterministic Tester", () => {
  it("scenario Bitcoin (generic adapter, UTXO account module)", () =>
    run(() => executeScenario(scenarioBitcoinAccountModule, "generic-adapter")));

  // Need a Speculos running the Bitcoin Test app: the legacy one (`SPECULOS_BITCOIN_LEGACY_API_URL`)
  // or app-bitcoin-new (`SPECULOS_BITCOIN_API_URL`).
  (process.env.SPECULOS_BITCOIN_LEGACY_API_URL ? it : it.skip)(
    "scenario Bitcoin (generic adapter, UTXO account module, legacy app in Speculos)",
    () => run(() => executeScenario(scenarioBitcoinAccountModuleSpeculos, "generic-adapter")),
  );

  (process.env.SPECULOS_BITCOIN_API_URL ? it : it.skip)(
    "scenario Bitcoin (generic adapter, UTXO account module, Bitcoin app in Speculos)",
    () => run(() => executeScenario(scenarioBitcoinAccountModuleSpeculosNew, "generic-adapter")),
  );

  (process.env.SPECULOS_BITCOIN_API_URL ? it : it.skip)(
    "scenario Bitcoin (generic adapter, UTXO account module, taproot, Bitcoin app in Speculos)",
    () =>
      run(() => executeScenario(scenarioBitcoinAccountModuleSpeculosTaproot, "generic-adapter")),
  );

  (process.env.SPECULOS_BITCOIN_API_URL ? it : it.skip)(
    "scenario Bitcoin (app bridges routed to the UTXO account module, Bitcoin app in Speculos)",
    () => run(() => executeScenario(scenarioBitcoinAppBridgeSpeculos, "generic-adapter")),
  );

  it("scenario Bitcoin (legacy bridge)", () =>
    run(() => executeScenario(scenarioBitcoin, "legacy")));

  it("scenario Bitcoin (generic adapter, single address)", () =>
    run(() => executeScenario(scenarioBitcoinGeneric, "generic-adapter")));

  it("scenario Bitcoin RBF (generic adapter, single address)", () =>
    run(() => executeScenario(scenarioBitcoinGenericRbf, "generic-adapter")));
});
