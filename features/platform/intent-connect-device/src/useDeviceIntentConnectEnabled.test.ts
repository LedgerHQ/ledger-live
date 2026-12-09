import { renderHook } from "@testing-library/react";
import { useFeature } from "@features/platform-feature-flags";
import { useDeviceIntentConnectEnabled } from "./useDeviceIntentConnectEnabled";

jest.mock("@features/platform-feature-flags", () => ({
  useFeature: jest.fn(),
}));

const mockedUseFeature = jest.mocked(useFeature);

function mockFlag(flag: { enabled: boolean; enabledManifestIds?: string[] } | null) {
  mockedUseFeature.mockReturnValue(
    flag
      ? ({
          enabled: flag.enabled,
          params: {
            variantId: "treatment",
            enabledManifestIds: flag.enabledManifestIds,
          },
        } as unknown as ReturnType<typeof useFeature>)
      : null,
  );
}

describe("useDeviceIntentConnectEnabled", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns true when the flag is enabled and the manifest id is allowlisted", () => {
    mockFlag({ enabled: true, enabledManifestIds: ["ledger-sync", "test-app"] });

    expect(renderHook(() => useDeviceIntentConnectEnabled("test-app")).result.current).toBe(true);
  });

  it("returns true when the flag is enabled and the wildcard '*' is present", () => {
    mockFlag({ enabled: true, enabledManifestIds: ["*"] });

    expect(renderHook(() => useDeviceIntentConnectEnabled("any-app")).result.current).toBe(true);
  });

  it("returns false when the flag is enabled but the manifest id is not allowlisted", () => {
    mockFlag({ enabled: true, enabledManifestIds: ["other-app"] });

    expect(renderHook(() => useDeviceIntentConnectEnabled("test-app")).result.current).toBe(false);
  });

  it("returns false when the flag is disabled even if the manifest id is allowlisted", () => {
    mockFlag({ enabled: false, enabledManifestIds: ["test-app", "*"] });

    expect(renderHook(() => useDeviceIntentConnectEnabled("test-app")).result.current).toBe(false);
  });

  it("returns false when the flag is missing", () => {
    mockFlag(null);

    expect(renderHook(() => useDeviceIntentConnectEnabled("test-app")).result.current).toBe(false);
  });
});
