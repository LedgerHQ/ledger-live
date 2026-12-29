import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, mock, test } from "node:test";
import { WebSocket } from "ws";
import type { MessageData } from "@ledgerhq/live-e2e-shared/bridge/types";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { closeBridge, initBridge } from "@e2e-mobile/bridge/server";
import type { CliCommand } from "@e2e-mobile/utils/CLIUtils";
import { findFreePort } from "@e2e-mobile/utils/FindFreePort";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { SpeculosUtils } from "@e2e-mobile/utils/SpeculosUtils";

const account = Account.ETH_1;
const speculosApp = account.currency.speculosApp;
const generatedAccount = {
  data: { id: "generated-eth-1", currencyId: account.currency.id, index: account.index },
  version: 1,
};

const commandNeedingDevice = () => {
  const cmd: CliCommand = mock.fn(() => "seeded with a device");
  cmd.canUseGeneratedUserdata = () => false;
  return cmd;
};

async function connectFakeApp(): Promise<MessageData[]> {
  const received: MessageData[] = [];
  const port = await findFreePort();
  const token = initBridge({ port });
  const app = new WebSocket(`ws://localhost:${port}?token=${token}`);
  app.on("message", raw => {
    const message: MessageData = JSON.parse(raw.toString());
    received.push(message);
    const reply = (type: string, payload = "") =>
      app.send(JSON.stringify({ type, id: message.id, payload }));
    if (message.type === "waitRemoteFlags") reply("remoteFlagsStatus", "fetched");
    else if (message.type === "getFlags") reply("appFlags", "{}");
    else reply("ACK");
  });
  await new Promise((resolve, reject) => app.once("open", resolve).once("error", reject));
  return received;
}

describe("InitializationManager speculosForSetupOnly", () => {
  const initialCwd = process.cwd();
  const initialGeneratedDir = process.env.E2E_GENERATED_USERDATA_DIR;
  let workDir: string;
  let received: MessageData[];
  let launch: ReturnType<typeof mock.fn<typeof SpeculosUtils.launchSpeculos>>;
  let setupMainApp: ReturnType<typeof mock.fn<typeof SpeculosUtils.setupMainSpeculosApp>>;

  const importedAccounts = () =>
    received.flatMap(message => (message.type === "importAccounts" ? message.payload : []));

  beforeEach(async () => {
    workDir = mkdtempSync(path.join(tmpdir(), "initialisation-manager-"));
    process.chdir(workDir);
    const generatedDir = path.join(workDir, "generated");
    mkdirSync(generatedDir);
    writeFileSync(
      path.join(generatedDir, `${account.currency.id}.json`),
      JSON.stringify({ data: { accounts: [generatedAccount] } }),
    );
    process.env.E2E_GENERATED_USERDATA_DIR = generatedDir;
    Reflect.set(globalThis, "driver", { capabilities: { "custom:state": {} } });

    launch = mock.fn(async () => ({ id: "device", port: 1 }));
    setupMainApp = mock.fn(async () => {});
    mock.method(SpeculosUtils, "launchSpeculos", launch);
    mock.method(SpeculosUtils, "setupMainSpeculosApp", setupMainApp);
    mock.method(SpeculosUtils, "registerSpeculos", () => {});
    mock.method(SpeculosUtils, "deleteSpeculos", async () => {});
    mock.method(SpeculosUtils, "isSpeculosRemote", () => false);
    received = await connectFakeApp();
  });

  afterEach(async () => {
    await closeBridge();
    mock.restoreAll();
    Reflect.deleteProperty(globalThis, "driver");
    process.chdir(initialCwd);
    if (initialGeneratedDir === undefined) delete process.env.E2E_GENERATED_USERDATA_DIR;
    else process.env.E2E_GENERATED_USERDATA_DIR = initialGeneratedDir;
    rmSync(workDir, { recursive: true, force: true });
  });

  test("launches no Speculos and loads the generated account and the test's flags", async () => {
    await InitializationManager.initialize({
      speculosApp,
      cliCommands: [liveDataCommand(account)],
      speculosForSetupOnly: true,
      featureFlags: { newSettings: { enabled: false } },
    });

    assert.equal(launch.mock.callCount(), 0);
    assert.equal(setupMainApp.mock.callCount(), 0);
    assert.deepEqual(importedAccounts(), [generatedAccount]);
    const newSettings = received.find(
      message => message.type === "overrideFeatureFlag" && message.payload.id === "newSettings",
    );
    assert.ok(newSettings?.type === "overrideFeatureFlag");
    assert.deepEqual(newSettings.payload.value, { enabled: false });
  });

  test("launches the main app when one of the commands needs a device", async () => {
    const command = commandNeedingDevice();

    await InitializationManager.initialize({
      speculosApp,
      cliCommands: [liveDataCommand(account), command],
      speculosForSetupOnly: true,
    });

    assert.deepEqual(
      launch.mock.calls.map(call => call.arguments[0]),
      [speculosApp.name],
    );
    assert.equal(setupMainApp.mock.callCount(), 1);
    assert.deepEqual(importedAccounts(), [generatedAccount]);
  });

  test("launches the main app when a command on an app needs a device", async () => {
    await InitializationManager.initialize({
      speculosApp,
      cliCommandsOnApp: [{ app: speculosApp, cmd: commandNeedingDevice() }],
      cliCommands: [liveDataCommand(account)],
      speculosForSetupOnly: true,
    });

    assert.equal(launch.mock.callCount(), 1);
    assert.equal(setupMainApp.mock.callCount(), 1);
  });

  test("launches the main app when there is no command to run", async () => {
    await InitializationManager.initialize({ speculosApp, speculosForSetupOnly: true });

    assert.equal(launch.mock.callCount(), 1);
    assert.equal(setupMainApp.mock.callCount(), 1);
  });

  test("launches the main app when the flag is not set", async () => {
    await InitializationManager.initialize({
      speculosApp,
      cliCommands: [liveDataCommand(account)],
    });

    assert.equal(launch.mock.callCount(), 1);
    assert.equal(setupMainApp.mock.callCount(), 1);
  });
});
