import {
  isDeveloperToolsUnlocked,
  lockDeveloperTools,
  subscribeToDeveloperToolsAccess,
  unlockDeveloperTools,
} from "./developerToolsAccess";

afterEach(() => {
  lockDeveloperTools();
});

describe("developer tools access", () => {
  it("starts locked", () => {
    expect(isDeveloperToolsUnlocked()).toBe(false);
  });

  it("unlocks, then locks again", () => {
    unlockDeveloperTools();
    expect(isDeveloperToolsUnlocked()).toBe(true);

    lockDeveloperTools();
    expect(isDeveloperToolsUnlocked()).toBe(false);
  });

  it("tells the subscribers when the access changes", () => {
    const listener = jest.fn();
    const unsubscribe = subscribeToDeveloperToolsAccess(listener);

    unlockDeveloperTools();
    lockDeveloperTools();

    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it("does not tell the subscribers when nothing changes", () => {
    const listener = jest.fn();
    const unsubscribe = subscribeToDeveloperToolsAccess(listener);

    lockDeveloperTools();
    unlockDeveloperTools();
    unlockDeveloperTools();

    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("stops telling a subscriber once it unsubscribed", () => {
    const listener = jest.fn();
    subscribeToDeveloperToolsAccess(listener)();

    unlockDeveloperTools();

    expect(listener).not.toHaveBeenCalled();
  });
});
