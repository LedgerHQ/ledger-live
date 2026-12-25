import { hasBlackCanvas } from "./hasBlackCanvas";

describe("hasBlackCanvas", () => {
  it.each([
    "/onboarding",
    "/onboarding/welcome",
    "/onboarding/device-onboarding",
    "/onboarding/device-onboarding/select-device",
  ])("should be black on %s", pathname => {
    expect(hasBlackCanvas(pathname)).toBe(true);
  });

  it.each(["/onboarding/select-device", "/onboarding/select-use-case", "/onboarding/sync/stax"])(
    "should keep the app background on %s",
    pathname => {
      expect(hasBlackCanvas(pathname)).toBe(false);
    },
  );
});
