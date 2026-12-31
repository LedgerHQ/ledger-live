import { buildSyncHash, cardanoDefaults, getKeychainObservableRange } from "./config";

describe("getKeychainObservableRange", () => {
  it.each([
    ["undefined", undefined],
    ["zero", 0],
    ["negative", -5],
    ["not an integer", 20.5],
    ["not a number", Number.NaN],
  ])("falls back to 20 when the configured range is %s", (_label, keychainObservableRange) => {
    expect(getKeychainObservableRange({ keychainObservableRange })).toBe(20);
  });

  it("returns the configured range when it is a positive integer", () => {
    expect(getKeychainObservableRange({ keychainObservableRange: 35 })).toBe(35);
  });

  it("is 20 in the Cardano defaults", () => {
    expect(cardanoDefaults.cardano.keychainObservableRange).toBe(20);
    expect(cardanoDefaults.cardano_testnet.keychainObservableRange).toBe(20);
  });
});

describe("buildSyncHash", () => {
  it("returns the tokens hash unchanged with the default range", () => {
    expect(buildSyncHash("0xabc", 20)).toBe("0xabc");
  });

  it("appends a custom range to the tokens hash", () => {
    expect(buildSyncHash("0xabc", 30)).toBe("0xabc:30");
  });

  it("gives a different hash for each range", () => {
    const hashes = [20, 30, 40].map(range => buildSyncHash("0xabc", range));

    expect(new Set(hashes).size).toBe(3);
  });
});
