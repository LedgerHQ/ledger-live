import { NativeModules } from "react-native";
import { getLaunchVisibility } from "./launchVisibility";

describe("getLaunchVisibility", () => {
  afterEach(() => {
    delete NativeModules.AppStartupModule;
  });

  it("returns when the app was on screen during the launch", () => {
    NativeModules.AppStartupModule = {
      getLaunchVisibility: () => ({ shownAfterMs: 420, backgroundMs: 3_000, isVisible: true }),
    };

    expect(getLaunchVisibility()).toEqual({
      shownAfterMs: 420,
      backgroundMs: 3_000,
      isVisible: true,
    });
  });

  it("returns a null shownAfterMs when no screen was shown yet", () => {
    NativeModules.AppStartupModule = {
      getLaunchVisibility: () => ({ backgroundMs: 0, isVisible: false }),
    };

    expect(getLaunchVisibility()).toEqual({
      shownAfterMs: null,
      backgroundMs: 0,
      isVisible: false,
    });
  });

  it("returns null when the process was not launched in the foreground", () => {
    NativeModules.AppStartupModule = { getLaunchVisibility: () => null };

    expect(getLaunchVisibility()).toBeNull();
  });

  it("returns null when the native module does not measure it", () => {
    NativeModules.AppStartupModule = { getProcessStartTime: () => null };

    expect(getLaunchVisibility()).toBeNull();
  });

  it("returns null when the native module is not linked", () => {
    expect(getLaunchVisibility()).toBeNull();
  });

  it("lets a native failure reach the caller", () => {
    NativeModules.AppStartupModule = {
      getLaunchVisibility: () => {
        throw new Error("native failure");
      },
    };

    expect(() => getLaunchVisibility()).toThrow("native failure");
  });
});
