import { createBridges } from "@ledgerhq/coin-internet_computer/bridge/index";
import { getGatewayUrl } from "@ledgerhq/coin-internet_computer/tuning";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { liveConfig } from "../../config/sharedConfig";

jest.mock("@ledgerhq/coin-internet_computer/bridge/index", () => ({ createBridges: jest.fn() }));

const gatewayOfTheBridges = async () => {
  await import("./setup");
  const [, context] = jest.mocked(createBridges).mock.calls[0];
  return getGatewayUrl(await context.config());
};

describe("Internet Computer setup", () => {
  beforeAll(() => LiveConfig.setConfig(liveConfig));
  afterEach(() => LiveConfig.setAllOverrides({}));

  it("should reach mainnet when the coin config names no gateway", async () => {
    expect(await gatewayOfTheBridges()).toBe("https://ic0.app");
  });

  it("should reach the gateway the coin config names when it names one", async () => {
    LiveConfig.setOverride("config_currency_internet_computer", {
      gateway: { url: "http://127.0.0.1:4943" },
    });

    expect(await gatewayOfTheBridges()).toBe("http://127.0.0.1:4943");
  });
});
