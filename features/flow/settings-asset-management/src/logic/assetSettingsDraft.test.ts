import { BITCOIN, STELLAR } from "../__tests__/fakeAssetManagementPort";
import { changesOf, draftOf, isDraftValid, parseConfirmations } from "./assetSettingsDraft";

const LIMITS = { min: 1, max: 6 };

describe("parseConfirmations", () => {
  it("accepts whole numbers within the limits, the limits included", () => {
    expect(parseConfirmations("1", LIMITS)).toBe(1);
    expect(parseConfirmations(" 6 ", LIMITS)).toBe(6);
  });

  it("refuses what is not a whole number within the limits", () => {
    expect(parseConfirmations("", LIMITS)).toBeUndefined();
    expect(parseConfirmations("2.5", LIMITS)).toBeUndefined();
    expect(parseConfirmations("0", LIMITS)).toBeUndefined();
    expect(parseConfirmations("7", LIMITS)).toBeUndefined();
    expect(parseConfirmations("1e1", LIMITS)).toBeUndefined();
  });
});

describe("changesOf", () => {
  it("lists only the settings the draft changes", () => {
    expect(changesOf(BITCOIN, draftOf(BITCOIN))).toEqual({});
    expect(changesOf(BITCOIN, { confirmations: "4", unitId: "8" })).toEqual({ confirmations: 4 });
    expect(changesOf(BITCOIN, { confirmations: "2", unitId: "0" })).toEqual({ unitId: "0" });
  });

  it("ignores confirmations that are not valid, and any asset without them", () => {
    expect(changesOf(BITCOIN, { confirmations: "9", unitId: "8" })).toEqual({});
    expect(changesOf(STELLAR, { confirmations: "", unitId: "7" })).toEqual({});
  });
});

describe("isDraftValid", () => {
  it("needs valid confirmations only for an asset that has them", () => {
    expect(isDraftValid(BITCOIN, { confirmations: "", unitId: "8" })).toBe(false);
    expect(isDraftValid(STELLAR, { confirmations: "", unitId: "7" })).toBe(true);
  });
});
