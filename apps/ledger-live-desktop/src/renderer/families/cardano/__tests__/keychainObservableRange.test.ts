import { getKeychainObservableRange } from "../keychainObservableRange";

const saveSetting = (value: unknown) =>
  window.localStorage.setItem(
    "experimentalFlags",
    JSON.stringify({ KEYCHAIN_OBSERVABLE_RANGE: value }),
  );

describe("getKeychainObservableRange", () => {
  const initialLaunchValue = process.env.KEYCHAIN_OBSERVABLE_RANGE;

  beforeEach(() => {
    window.localStorage.clear();
    delete process.env.KEYCHAIN_OBSERVABLE_RANGE;
  });

  afterAll(() => {
    if (initialLaunchValue !== undefined) {
      process.env.KEYCHAIN_OBSERVABLE_RANGE = initialLaunchValue;
    }
  });

  it("returns nothing when no value is set", () => {
    expect(getKeychainObservableRange()).toBeUndefined();
  });

  it.each([30, "30"])("returns the saved setting %p", saved => {
    saveSetting(saved);

    expect(getKeychainObservableRange()).toBe(30);
  });

  it("returns the launch value", () => {
    process.env.KEYCHAIN_OBSERVABLE_RANGE = "40";

    expect(getKeychainObservableRange()).toBe(40);
  });

  it("prefers the launch value to the saved setting", () => {
    saveSetting(30);
    process.env.KEYCHAIN_OBSERVABLE_RANGE = "40";

    expect(getKeychainObservableRange()).toBe(40);
  });

  it("lets a launch value of 0 hide the saved setting", () => {
    saveSetting(30);
    process.env.KEYCHAIN_OBSERVABLE_RANGE = "0";

    expect(getKeychainObservableRange()).toBe(0);
  });

  it.each(["", "abc"])("falls back to the saved setting when the launch value is %p", launch => {
    saveSetting(30);
    process.env.KEYCHAIN_OBSERVABLE_RANGE = launch;

    expect(getKeychainObservableRange()).toBe(30);
  });

  it.each(["abc", 1.5, null, true])("ignores the saved setting %p", saved => {
    saveSetting(saved);

    expect(getKeychainObservableRange()).toBeUndefined();
  });

  it("reads the saved setting each time it is asked", () => {
    saveSetting(30);
    getKeychainObservableRange();

    saveSetting(60);

    expect(getKeychainObservableRange()).toBe(60);
  });
});
