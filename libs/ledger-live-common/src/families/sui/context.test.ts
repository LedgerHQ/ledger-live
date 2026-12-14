import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getNetworkState, setNetworkState } from "@ledgerhq/live-network";
import { suiConfig } from "./config";
import { setSuiTransport, suiContext } from "./context";

describe("suiContext", () => {
  let savedConfig: typeof LiveConfig.instance.config;
  let savedProvider: typeof LiveConfig.instance.provider;
  const savedVersion = getNetworkState().ledgerClientVersion;

  beforeEach(() => {
    savedConfig = LiveConfig.instance.config;
    savedProvider = LiveConfig.instance.provider;
    LiveConfig.setConfig(suiConfig);
    LiveConfig.instance.provider = undefined;
  });

  afterEach(() => {
    LiveConfig.setConfig(savedConfig);
    LiveConfig.instance.provider = savedProvider;
    setNetworkState({ ledgerClientVersion: savedVersion });
    setSuiTransport("grpc");
  });

  it("resolves the endpoints of each currency", async () => {
    const mainnet = await suiContext.config("sui");
    const testnet = await suiContext.config("sui_testnet");

    expect(mainnet.node.grpcUrl).toBe("https://sui.coin.ledger.com");
    expect(testnet.node.grpcUrl).toBe("https://fullnode.testnet.sui.io:443");
  });

  it("answers the sui currency when none is given", async () => {
    expect((await suiContext.config()).name).toBe("Sui");
  });

  it("merges the transport of the feature flag, which LiveConfig does not carry", async () => {
    expect((await suiContext.config("sui")).features).toEqual({ transport: "grpc" });

    setSuiTransport("graphql");

    expect((await suiContext.config("sui")).features).toEqual({ transport: "graphql" });
  });

  it("injects the client version the app registered with the network layer", async () => {
    setNetworkState({ ledgerClientVersion: "lld/7.7.7" });

    expect((await suiContext.config("sui")).ledgerClientVersion).toBe("lld/7.7.7");
  });

  it("prefers the app version over a remote override", async () => {
    setNetworkState({ ledgerClientVersion: "lld/7.7.7" });
    LiveConfig.setProvider({ getValueByKey: () => ({ ledgerClientVersion: "remote/1" }) });

    expect((await suiContext.config("sui")).ledgerClientVersion).toBe("lld/7.7.7");
  });

  it("drops a remote version when the app has none, so the header is left out", async () => {
    setNetworkState({ ledgerClientVersion: "" });
    LiveConfig.setProvider({ getValueByKey: () => ({ ledgerClientVersion: "remote/1" }) });

    expect("ledgerClientVersion" in (await suiContext.config("sui"))).toBe(false);
  });
});
