import { renderHook } from "tests/testSetup";
import { useModularDialogAnalytics } from "../useModularDialogAnalytics";
import { track } from "@shared/analytics";
import { EnhancedModularDrawerConfiguration } from "@ledgerhq/live-common/wallet-api/ModularDrawer/types";
import { EVENTS_NAME } from "../modularDialog.types";

describe("useModularDialogAnalytics", () => {
  it("tracks event with default params", () => {
    const madState = { flow: "testFlow", source: "testSource" };

    const { result } = renderHook(() => useModularDialogAnalytics(), {
      initialState: { modularDialog: madState },
    });

    const eventName = EVENTS_NAME.ASSET_CLICKED;
    const params = { asset: "assettest", page: "pagetest" };

    result.current.trackModularDialogEvent(eventName, params);

    expect(track).toHaveBeenCalledWith(eventName, { ...params, ...madState });
  });

  it("tracks the receive flow as `receive`", () => {
    const { result } = renderHook(() => useModularDialogAnalytics(), {
      initialState: { modularDialog: { flow: "receive_flow", source: "testSource" } },
    });
    const params = { asset: "assettest", page: "pagetest" };

    result.current.trackModularDialogEvent(EVENTS_NAME.ASSET_CLICKED, params);

    expect(track).toHaveBeenCalledWith(EVENTS_NAME.ASSET_CLICKED, {
      ...params,
      flow: "receive",
      source: "testSource",
    });
  });

  it("formats and tracks asset configuration when formatAssetConfig is true", () => {
    const { result } = renderHook(() => useModularDialogAnalytics());

    const eventName = EVENTS_NAME.ASSET_CLICKED;
    const params = { asset: "assettest", page: "pagetest" };

    const assetsConfig: EnhancedModularDrawerConfiguration["assets"] = {
      filter: "topNetworks",
    };

    result.current.trackModularDialogEvent(eventName, params, {
      formatAssetConfig: true,
      assetsConfig,
    });

    expect(track).toHaveBeenCalledWith(eventName, {
      ...params,
      asset_component_features: {
        apy: false,
        balance: false,
        filter: true,
        market_trend: false,
      },
      flow: "",
      source: "",
    });
  });

  it("formats and tracks network configuration when formatNetworkConfig is true", () => {
    const { result } = renderHook(() => useModularDialogAnalytics());

    const eventName = EVENTS_NAME.NETWORK_CLICKED;
    const params = { network: "networktest", page: "pagetest" };
    const networksConfig: EnhancedModularDrawerConfiguration["networks"] = {
      leftElement: "numberOfAccounts",
    };

    result.current.trackModularDialogEvent(eventName, params, {
      formatNetworkConfig: true,
      networksConfig,
    });

    expect(track).toHaveBeenCalledWith(eventName, {
      ...params,
      network_component_features: expect.anything(),
      flow: "",
      source: "",
    });
  });
});
