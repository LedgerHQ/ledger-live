import { renderHook } from "@tests/test-renderer";
import { useFeature } from "@features/platform-feature-flags";
import { useDeviceIntentFeeSelectionEnabled } from "./useDeviceIntentSignEnabled";

jest.mock("@features/platform-feature-flags", () => ({
  useFeature: jest.fn(),
}));

const mockedUseFeature = jest.mocked(useFeature);

function mockFlag(flag: {
  enabled: boolean;
  enabledManifestIds: string[];
  feeSelectionManifestIds?: string[];
}) {
  mockedUseFeature.mockReturnValue({
    enabled: flag.enabled,
    params: {
      variantId: "control",
      enabledManifestIds: flag.enabledManifestIds,
      feeSelectionManifestIds: flag.feeSelectionManifestIds,
    },
  } as unknown as ReturnType<typeof useFeature>);
}

describe("useDeviceIntentFeeSelectionEnabled", () => {
  it("is enabled for a manifest that is both enabled and listed for fee selection", () => {
    mockFlag({ enabled: true, enabledManifestIds: ["wc"], feeSelectionManifestIds: ["wc"] });

    expect(renderHook(() => useDeviceIntentFeeSelectionEnabled("wc")).result.current).toBe(true);
  });

  it("is disabled for a manifest listed for fee selection but not enabled for device intent sign", () => {
    mockFlag({ enabled: true, enabledManifestIds: ["swap"], feeSelectionManifestIds: ["wc"] });

    expect(renderHook(() => useDeviceIntentFeeSelectionEnabled("wc")).result.current).toBe(false);
  });

  it("is disabled for an enabled manifest that is not listed for fee selection", () => {
    mockFlag({ enabled: true, enabledManifestIds: ["wc"], feeSelectionManifestIds: [] });

    expect(renderHook(() => useDeviceIntentFeeSelectionEnabled("wc")).result.current).toBe(false);
  });

  it("is disabled while the flag is off", () => {
    mockFlag({ enabled: false, enabledManifestIds: ["wc"], feeSelectionManifestIds: ["wc"] });

    expect(renderHook(() => useDeviceIntentFeeSelectionEnabled("wc")).result.current).toBe(false);
  });
});
