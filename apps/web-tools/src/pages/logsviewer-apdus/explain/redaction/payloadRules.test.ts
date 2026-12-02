import {
  APP_RULES,
  COMMON_RULES,
  DASHBOARD_RULES,
  GLOBAL_HARD_BLOCKS,
  dispatchExchange,
  type DispatchInput,
} from "./payloadRules";

const input = (key: string, patch: Partial<DispatchInput> = {}): DispatchInput => ({
  cla: parseInt(key.slice(0, 2), 16),
  key,
  app: null,
  deviceApps: [],
  trackedApp: null,
  trackedOs: false,
  ...patch,
});

const trackedEthereum = { app: "Ethereum", trackedApp: "Ethereum" };

describe("dispatchExchange", () => {
  it.each([
    ["e050", "SecureChannel"],
    ["e051", "SecureChannel"],
    ["e052", "SecureChannel"],
    ["e053", "SecureChannel"],
    ["e0d2", "DeviceName"],
    ["e0d4", "DeviceName"],
    ["e060", "LockScreen"],
    ["e063", "LockScreen"],
    ["e065", "LockScreen"],
    ["e066", "LockScreen"],
    ["e06a", "AppStorage"],
    ["e06f", "AppStorage"],
    ["e02e", "Contacts"],
    ["b010", "Contacts"],
    ["f801", "BitcoinInterrupted"],
    ["e102", "WalletPolicy"],
  ])("should block %s as %s in any app and layer", (key, reason) => {
    const blocked = { kind: "blocked", reason };
    expect(dispatchExchange(input(key))).toEqual(blocked);
    expect(dispatchExchange(input(key, trackedEthereum))).toEqual(blocked);
    expect(dispatchExchange(input(key, { trackedOs: true }))).toEqual(blocked);
  });

  it("should keep E0 64 out of the lock screen block", () => {
    expect(GLOBAL_HARD_BLOCKS.has("e064")).toBe(false);
  });

  it.each(["e042", "e044", "e048", "e04a"])(
    "should block %s in a Bitcoin app even when untracked",
    key => {
      expect(dispatchExchange(input(key, { app: "Bitcoin" }))).toEqual({
        kind: "blocked",
        reason: "BitcoinTx",
      });
      expect(
        dispatchExchange(input(key, { app: "Bitcoin Test", trackedApp: "Bitcoin Test" })),
      ).toEqual({
        kind: "blocked",
        reason: "BitcoinTx",
      });
    },
  );

  it.each(["Bitcoin", "Bitcoin Test"])(
    "should block Bitcoin transactions when the device reports %s whatever the table app",
    deviceApp => {
      expect(
        dispatchExchange(input("e044", { ...trackedEthereum, deviceApps: [deviceApp] })),
      ).toEqual({ kind: "blocked", reason: "BitcoinTx" });
    },
  );

  it("should not apply Bitcoin blocks to other apps", () => {
    expect(dispatchExchange(input("e042", trackedEthereum))).toEqual({
      kind: "rule",
      scope: "app",
      rule: null,
    });
  });

  it.each([
    ["Exchange", "ExchangeApp"],
    ["Ledger Sync", "LedgerSync"],
  ])("should block every command of the %s app", (app, reason) => {
    ["e006", "b001", "e0ff"].forEach(key =>
      expect(dispatchExchange(input(key, { app }))).toEqual({ kind: "blocked", reason }),
    );
  });

  it.each([
    ["Exchange", "ExchangeApp"],
    ["Ledger Sync", "LedgerSync"],
  ])(
    "should block every command when the device reports the %s app even without a table",
    (deviceApp, reason) => {
      ["e007", "b001", "e0ff"].forEach(key =>
        expect(dispatchExchange(input(key, { deviceApps: [deviceApp] }))).toEqual({
          kind: "blocked",
          reason,
        }),
      );
    },
  );

  it("should block a library app hosted by the Exchange app", () => {
    expect(
      dispatchExchange(input("e005", { ...trackedEthereum, deviceApps: ["Exchange", "Exchange"] })),
    ).toEqual({ kind: "blocked", reason: "ExchangeApp" });
  });

  it("should apply common rules before the untracked rule", () => {
    expect(dispatchExchange(input("b001"))).toEqual({
      kind: "rule",
      scope: "common",
      rule: COMMON_RULES.get("b001"),
    });
    expect(dispatchExchange(input("b0a7"))).toMatchObject({
      scope: "common",
      rule: COMMON_RULES.get("b0a7"),
    });
    expect(dispatchExchange(input("b006"))).toEqual({ kind: "rule", scope: "common", rule: null });
  });

  it("should give lengths only when no app is tracked", () => {
    expect(dispatchExchange(input("e002", { app: "Ethereum" }))).toEqual({ kind: "lengths-only" });
    expect(dispatchExchange(input("e010"))).toEqual({ kind: "lengths-only" });
  });

  it("should resolve the E0 10 collision through the tracked layer", () => {
    expect(dispatchExchange(input("e010", { trackedOs: true }))).toEqual({
      kind: "rule",
      scope: "dashboard",
      rule: DASHBOARD_RULES.get("e010"),
    });
    expect(dispatchExchange(input("e010", trackedEthereum))).toEqual({
      kind: "rule",
      scope: "app",
      rule: null,
    });
  });

  it.each(["e001", "e010", "e0d8", "e0de", "e0df", "e064"])(
    "should allow dashboard command %s",
    key => {
      expect(dispatchExchange(input(key, { trackedOs: true }))).toMatchObject({
        kind: "rule",
        scope: "dashboard",
      });
    },
  );

  it.each(["e0e0", "e0ff", "e002", "f001"])("should block dashboard command %s by default", key => {
    expect(dispatchExchange(input(key, { trackedOs: true }))).toEqual({
      kind: "blocked",
      reason: "Dashboard",
    });
  });

  it("should apply app rules for tracked apps and fall back to opaque", () => {
    expect(dispatchExchange(input("e002", trackedEthereum))).toEqual({
      kind: "rule",
      scope: "app",
      rule: APP_RULES.get("Ethereum")?.get("e002"),
    });
    expect(dispatchExchange(input("e005", { app: "Solana", trackedApp: "Solana" }))).toMatchObject({
      rule: APP_RULES.get("Solana")?.get("e005"),
    });
    expect(
      dispatchExchange(input("e100", { app: "Bitcoin", trackedApp: "Bitcoin" })),
    ).toMatchObject({
      rule: APP_RULES.get("Bitcoin")?.get("e100"),
    });
    expect(dispatchExchange(input("f901", { app: "Polkadot", trackedApp: "Polkadot" }))).toEqual({
      kind: "rule",
      scope: "app",
      rule: null,
    });
  });
});
