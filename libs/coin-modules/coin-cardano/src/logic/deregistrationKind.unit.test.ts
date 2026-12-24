import { getCardanoAccountFixture } from "../fixtures/accounts";
import { getDelegationFixture } from "../fixtures/delegation";
import { getDeregistrationKind } from "./deregistrationKind";

const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";
const NO_POOL = { poolId: undefined };

describe("getDeregistrationKind", () => {
  it.each([
    ["a pool", {}, "undelegate"],
    ["a pool and a vote delegation", { dRepHex: "2" }, "undelegate"],
    ["only an effective vote delegation", { ...NO_POOL, dRepHex: "2" }, "stopVote"],
    ["only an unknown DRep status", { ...NO_POOL, dRepHex: DREP_HEX }, "stopVote"],
    ["only an unsupported vote delegation", { ...NO_POOL, dRepHex: "ff" }, "stopVote"],
    ["only a retired DRep", { ...NO_POOL, dRepHex: DREP_HEX, dRepRetired: true }, "recoverDeposit"],
    ["neither a pool nor a vote delegation", NO_POOL, "recoverDeposit"],
    ["an unregistered stake key", { ...NO_POOL, status: false }, undefined],
  ])("with %s", (_name, delegation, expected) => {
    const account = getCardanoAccountFixture({ delegation: getDelegationFixture(delegation) });

    expect(getDeregistrationKind(account)).toBe(expected);
  });

  it("is undefined without a delegation", () => {
    expect(getDeregistrationKind(getCardanoAccountFixture({}))).toBeUndefined();
  });
});
