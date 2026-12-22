import BigNumber from "bignumber.js";
import type { CardanoDelegation } from "../types";
import { getCurrentVoteDelegation } from "./currentVoteDelegation";

const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";
const DREP_ID = "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx";

const delegation = (extra: Partial<CardanoDelegation>): CardanoDelegation => ({
  status: true,
  deposit: "2000000",
  poolId: undefined,
  ticker: undefined,
  name: undefined,
  dRepHex: undefined,
  rewards: new BigNumber(0),
  ...extra,
});

describe("getCurrentVoteDelegation", () => {
  it.each([
    ["no delegation", undefined],
    ["a delegation without a DRep", delegation({})],
    ["an empty DRep code", delegation({ dRepHex: "" })],
  ])("reports none for %s", (_name, input) => {
    expect(getCurrentVoteDelegation(input)).toEqual({ type: "none" });
  });

  it("reports Always Abstain", () => {
    expect(getCurrentVoteDelegation(delegation({ dRepHex: "2" }))).toEqual({ type: "abstain" });
  });

  it("reports Always No Confidence", () => {
    expect(getCurrentVoteDelegation(delegation({ dRepHex: "3" }))).toEqual({
      type: "noConfidence",
    });
  });

  it("reports a DRep with its CIP-129 ID, name and retirement", () => {
    const current = getCurrentVoteDelegation(
      delegation({ dRepHex: DREP_HEX, dRepName: "Army of Spies", dRepRetired: false }),
    );

    expect(current).toEqual({
      type: "drep",
      dRepId: DREP_ID,
      name: "Army of Spies",
      retired: false,
    });
  });

  it("reports a retired DRep as retired", () => {
    expect(getCurrentVoteDelegation(delegation({ dRepHex: DREP_HEX, dRepRetired: true }))).toEqual({
      type: "drep",
      dRepId: DREP_ID,
      retired: true,
    });
  });

  it("leaves the name and the retirement out when they are unknown", () => {
    expect(getCurrentVoteDelegation(delegation({ dRepHex: DREP_HEX }))).toEqual({
      type: "drep",
      dRepId: DREP_ID,
    });
  });

  it("keeps a code it cannot read apart from no delegation", () => {
    expect(getCurrentVoteDelegation(delegation({ dRepHex: "zz" }))).toEqual({
      type: "unsupported",
    });
  });
});
