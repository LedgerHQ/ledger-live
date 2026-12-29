import {
  DEFAULT_ZCASH_PRIVATE_INFO,
  ZCASH_ACTIVATION_DATE_STRING,
} from "@ledgerhq/coin-zcash/constants";
import {
  buildActivatedPrivateInfo,
  isCostlyBirthday,
  isInvalidBirthday,
  localToday,
} from "../activation";

describe("localToday", () => {
  it("uses the local calendar parts, zero padded", () => {
    expect(localToday(new Date(2026, 8, 5, 23, 59))).toBe("2026-09-05");
  });
});

describe("isInvalidBirthday", () => {
  const today = "2026-12-21";

  it.each([
    "",
    "not-a-date",
    "2026-07-27",
    "2026-12-22",
    "2026-11-31",
    "1793404800000",
    "2026-1-5",
  ])("rejects %p", value => {
    expect(isInvalidBirthday(value, today)).toBe(true);
  });

  it.each([today, ZCASH_ACTIVATION_DATE_STRING])("accepts %p", value => {
    expect(isInvalidBirthday(value, today)).toBe(false);
  });
});

describe("isCostlyBirthday", () => {
  it("is not costly for today", () => {
    expect(isCostlyBirthday("2026-12-21", "2026-12-21", false)).toBe(false);
  });

  it("is costly for an earlier date", () => {
    expect(isCostlyBirthday("2026-10-01", "2026-12-21", false)).toBe(true);
  });

  it("is costly when syncing from zero", () => {
    expect(isCostlyBirthday("2026-12-21", "2026-12-21", true)).toBe(true);
  });
});

describe("buildActivatedPrivateInfo", () => {
  const input = { ufvk: "uview1abc", birthday: "2026-12-21", shieldedAddress: "u1addr" };

  it("starts from the default private info when there is none", () => {
    const info = buildActivatedPrivateInfo(undefined, { ...input, startSyncNow: true });
    expect(info).toEqual({
      ...DEFAULT_ZCASH_PRIVATE_INFO,
      ...input,
      syncState: "ready",
      lastSyncError: null,
    });
  });

  it("writes ready when the sync starts now", () => {
    expect(buildActivatedPrivateInfo(undefined, { ...input, startSyncNow: true }).syncState).toBe(
      "ready",
    );
  });

  it("writes stopped with no sync error for later", () => {
    const info = buildActivatedPrivateInfo(
      { ...DEFAULT_ZCASH_PRIVATE_INFO, lastSyncError: "boom" },
      { ...input, startSyncNow: false },
    );
    expect(info.syncState).toBe("stopped");
    expect(info.lastSyncError).toBeNull();
  });

  it("keeps the other fields of the existing info", () => {
    const info = buildActivatedPrivateInfo(
      { ...DEFAULT_ZCASH_PRIVATE_INFO, progress: 42 },
      { ...input, startSyncNow: false },
    );
    expect(info.progress).toBe(42);
  });
});
