import { renderHook, withFlagOverrides } from "tests/testSetup";
import { useRecoverRestoreAvailable } from "./useRecoverRestoreAvailable";

type Conditions = { recover?: boolean; recoverServiceEnabled?: boolean };

function availableWith({ recover, recoverServiceEnabled = true }: Conditions = {}) {
  const initialState = withFlagOverrides({
    deviceOnboarding: { enabled: true, params: recover === undefined ? {} : { recover } },
    protectServicesDesktop: {
      enabled: recoverServiceEnabled,
      params: { protectId: "protect-prod" },
    },
  });
  return renderHook(() => useRecoverRestoreAvailable(), { initialState }).result.current;
}

describe("useRecoverRestoreAvailable", () => {
  it("is available when the recover param is on and the Recover service is enabled", () => {
    expect(availableWith({ recover: true })).toBe(true);
  });

  it("is available by default", () => {
    expect(availableWith()).toBe(true);
  });

  it("is not available when the recover param is off", () => {
    expect(availableWith({ recover: false })).toBe(false);
  });

  it("is not available when the Recover service is disabled", () => {
    expect(availableWith({ recover: true, recoverServiceEnabled: false })).toBe(false);
  });
});
