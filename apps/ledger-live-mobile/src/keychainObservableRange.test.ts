import Config from "react-native-config";
import { getKeychainObservableRange } from "./keychainObservableRange";

describe("getKeychainObservableRange", () => {
  afterEach(() => {
    delete Config.KEYCHAIN_OBSERVABLE_RANGE;
  });

  it("returns nothing when no value is set", () => {
    expect(getKeychainObservableRange()).toBeUndefined();
  });

  it("returns the configured value", () => {
    Config.KEYCHAIN_OBSERVABLE_RANGE = "30";

    expect(getKeychainObservableRange()).toBe(30);
  });

  it.each(["", "abc"])("ignores the value %p", value => {
    Config.KEYCHAIN_OBSERVABLE_RANGE = value;

    expect(getKeychainObservableRange()).toBeUndefined();
  });

  it("reads the value each time it is asked", () => {
    Config.KEYCHAIN_OBSERVABLE_RANGE = "30";
    getKeychainObservableRange();

    Config.KEYCHAIN_OBSERVABLE_RANGE = "60";

    expect(getKeychainObservableRange()).toBe(60);
  });
});
