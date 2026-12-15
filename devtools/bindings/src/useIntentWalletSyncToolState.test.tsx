import { renderHook } from "@testing-library/react";
import { useIntentWalletSyncToolState } from "./useIntentWalletSyncToolState";
import { useKeyRingIntentWalletSyncToolState } from "./useKeyRingIntentWalletSyncToolState";
import { useLegacyIntentWalletSyncToolState } from "./useLegacyIntentWalletSyncToolState";

jest.mock("./useKeyRingIntentWalletSyncToolState", () => ({
  useKeyRingIntentWalletSyncToolState: jest.fn(() => ({ form: "keyRing" })),
}));
jest.mock("./useLegacyIntentWalletSyncToolState", () => ({
  useLegacyIntentWalletSyncToolState: jest.fn(() => ({ form: "legacy" })),
}));

describe("useIntentWalletSyncToolState", () => {
  beforeEach(() => jest.clearAllMocks());

  it("should drive the key ring form when the params carry a key ring client", () => {
    const params = { keyRing: {} } as Parameters<typeof useKeyRingIntentWalletSyncToolState>[0];

    const { result } = renderHook(() => useIntentWalletSyncToolState(params));

    expect(result.current).toEqual({ form: "keyRing" });
    expect(useKeyRingIntentWalletSyncToolState).toHaveBeenCalledWith(params);
    expect(useLegacyIntentWalletSyncToolState).not.toHaveBeenCalled();
  });

  it("should drive the legacy form otherwise", () => {
    const params = { sdk: {} } as Parameters<typeof useLegacyIntentWalletSyncToolState>[0];

    const { result } = renderHook(() => useIntentWalletSyncToolState(params));

    expect(result.current).toEqual({ form: "legacy" });
    expect(useLegacyIntentWalletSyncToolState).toHaveBeenCalledWith(params);
    expect(useKeyRingIntentWalletSyncToolState).not.toHaveBeenCalled();
  });
});
