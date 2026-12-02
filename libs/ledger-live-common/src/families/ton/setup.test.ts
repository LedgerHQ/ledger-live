import { createBridges } from "@ledgerhq/coin-ton/bridge/js";
import { tonDefaults } from "@ledgerhq/coin-ton/config";
import { getNodeUrl } from "@ledgerhq/coin-ton/tuning";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { liveConfig } from "../../config/sharedConfig";

jest.mock("@ledgerhq/coin-ton/bridge/js", () => ({ createBridges: jest.fn() }));

describe("TON setup", () => {
  let context: Parameters<typeof createBridges>[1];
  const nodeOfTheBridges = async () => getNodeUrl(await context.config());

  beforeAll(async () => {
    LiveConfig.setConfig(liveConfig);
    await import("./setup");
    [, context] = jest.mocked(createBridges).mock.calls[0];
  });
  afterEach(() => LiveConfig.setAllOverrides({}));

  it("should reach the Ledger indexer by default", async () => {
    expect(await nodeOfTheBridges()).toBe("https://ton.coin.ledger.com/api/v3");
  });

  it("should reach the indexer the coin config names", async () => {
    LiveConfig.setOverride("config_currency_ton", {
      ...tonDefaults.ton,
      node: { url: "http://127.0.0.1:18083/api/v3" },
    });

    expect(await nodeOfTheBridges()).toBe("http://127.0.0.1:18083/api/v3");
  });
});
