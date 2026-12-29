import assert from "node:assert/strict";
import test from "node:test";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { MOCK_FLEX } from "./devices";
import { mockServerEnv } from "./launchEnv";

const flexDevice = { modelId: DeviceModelId.europa, ...MOCK_FLEX, firmware_version: "1.7.2" };

test("omits MOCK_SERVER_SEED when no seed is given", async () => {
  const env = await mockServerEnv({ devices: [flexDevice] });

  assert.equal(env.MOCK_SERVER_TRANSPORT, "1");
  assert.equal("MOCK_SERVER_SEED" in env, false);
  assert.deepEqual(JSON.parse(env.MOCK_SERVER_SESSION), { devices: [flexDevice] });
});

test("sets MOCK_SERVER_SEED without leaking it into MOCK_SERVER_SESSION", async () => {
  const seed = "abandon abandon abandon about";
  const env = await mockServerEnv({ devices: [flexDevice], seed: `  ${seed}  ` });

  assert.equal(env.MOCK_SERVER_SEED, seed);
  assert.equal("seed" in JSON.parse(env.MOCK_SERVER_SESSION), false);
});
