import { renderHook, withFlagOverrides } from "tests/testSetup";
import { useRecoverRestoreAvailable } from "./useRecoverRestoreAvailable";

function availableWith(recover?: boolean) {
  const initialState = withFlagOverrides({
    deviceOnboarding: { enabled: true, params: recover === undefined ? {} : { recover } },
  });
  return renderHook(() => useRecoverRestoreAvailable(), { initialState }).result.current;
}

describe("useRecoverRestoreAvailable", () => {
  it("is available when the recover param is on", () => {
    expect(availableWith(true)).toBe(true);
  });

  it("is available by default", () => {
    expect(availableWith()).toBe(true);
  });

  it("is not available when the recover param is off", () => {
    expect(availableWith(false)).toBe(false);
  });
});
