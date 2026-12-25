import type { Operation, OperationType } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { getCardanoAccountFixture } from "../fixtures/accounts";
import { getDelegationFixture } from "../fixtures/delegation";
import { CardanoNotEnoughFunds } from "../errors";
import type { CardanoDelegation, TransactionStatus } from "../types";
import {
  canPrepareUndelegation,
  getPreparationStatus,
  getUndelegationPreparation,
  isVoteRequiredToUndelegate,
} from "./undelegationPreparation";
import { ABSTAIN_VOTE_TARGET, type VoteTarget } from "./voteTarget";

const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";
const DREP: VoteTarget = {
  type: "drep",
  dRepId: "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx",
};
const LONG_AGO = "2026-01-05T00:00:00.000Z";
const RECENT = "2026-10-05T00:00:00.000Z";

const retiredDRep = { dRepHex: DREP_HEX, dRepRetired: true };
const unknownDRep = { dRepHex: DREP_HEX };

const operation = (type: OperationType, date: string, extra: object = {}, hasFailed = false) =>
  ({ type, date: new Date(date), extra, hasFailed }) as Operation;
const vote = (date: string, voteTarget = ABSTAIN_VOTE_TARGET as VoteTarget, hasFailed = false) =>
  operation("DELEGATE_VOTE", date, { voteTarget }, hasFailed);

const accountWith = (
  delegation: Partial<CardanoDelegation>,
  operations: Operation[] = [],
  pendingOperations: Operation[] = [],
) => ({
  ...getCardanoAccountFixture({
    delegation: getDelegationFixture({ rewards: new BigNumber(5e6), ...delegation }),
  }),
  operations,
  pendingOperations,
});

describe("getUndelegationPreparation", () => {
  it.each([
    ["no vote delegation", { dRepHex: undefined }, "needed"],
    ["a retired DRep", retiredDRep, "needed"],
    ["Always Abstain", { dRepHex: "2" }, "notNeeded"],
    ["Always No Confidence", { dRepHex: "3" }, "notNeeded"],
    ["an unknown DRep status", unknownDRep, "notNeeded"],
    ["no vote delegation and no rewards", { rewards: new BigNumber(0) }, "notNeeded"],
    ["a retired DRep and no rewards", { ...retiredDRep, rewards: new BigNumber(0) }, "notNeeded"],
  ])("with %s", (_name, delegation, expected) => {
    expect(getUndelegationPreparation(accountWith(delegation))).toBe(expected);
  });

  it("is not needed without a delegation", () => {
    const account = getCardanoAccountFixture({ delegation: undefined });

    expect(getUndelegationPreparation(account)).toBe("notNeeded");
  });

  it("waits for a pending operation", () => {
    const account = accountWith({ dRepHex: undefined }, [], [vote(RECENT)]);

    expect(getUndelegationPreparation(account)).toBe("pending");
  });

  it.each([
    ["recent", RECENT],
    ["old", LONG_AGO],
  ])("reports a %s Abstain vote that the delegation does not show yet", (_name, date) => {
    expect(getUndelegationPreparation(accountWith({ dRepHex: undefined }, [vote(date)]))).toBe(
      "voteNotSynced",
    );
  });

  it.each([
    ["a failed vote", [vote(RECENT, ABSTAIN_VOTE_TARGET, true)]],
    ["a later vote for a DRep", [vote(RECENT, DREP), vote(LONG_AGO)]],
    [
      "a later undelegation, which ended the vote",
      [operation("UNDELEGATE", RECENT), vote(LONG_AGO)],
    ],
  ])("is needed after %s", (_name, operations) => {
    expect(getUndelegationPreparation(accountWith({ dRepHex: undefined }, operations))).toBe(
      "needed",
    );
  });

  it("is not needed once the delegation shows the Abstain vote", () => {
    expect(getUndelegationPreparation(accountWith({ dRepHex: "2" }, [vote(RECENT)]))).toBe(
      "notNeeded",
    );
  });

  describe("when the user chose to replace an unknown vote", () => {
    const options = { replaceUnknownVote: true };

    it("is needed for an unknown DRep status", () => {
      expect(getUndelegationPreparation(accountWith(unknownDRep), options)).toBe("needed");
    });

    it.each([
      ["an effective vote", { dRepHex: "2" }],
      ["no rewards", { ...unknownDRep, rewards: new BigNumber(0) }],
    ])("is not needed with %s", (_name, delegation) => {
      expect(getUndelegationPreparation(accountWith(delegation), options)).toBe("notNeeded");
    });
  });
});

describe("isVoteRequiredToUndelegate", () => {
  it.each([
    ["no vote delegation", { dRepHex: undefined }, true],
    ["a retired DRep", retiredDRep, true],
    ["an unknown DRep status", unknownDRep, false],
    ["an effective vote", { dRepHex: "2" }, false],
    ["no rewards", { rewards: new BigNumber(0) }, false],
  ])("with %s: %s", (_name, delegation, expected) => {
    expect(isVoteRequiredToUndelegate(accountWith(delegation))).toBe(expected);
  });
});

describe("canPrepareUndelegation", () => {
  it.each([
    ["needed", true],
    ["voteNotSynced", true],
    ["pending", false],
    ["notNeeded", false],
  ] as const)("when the preparation is %s: %s", (preparation, expected) => {
    expect(canPrepareUndelegation(preparation)).toBe(expected);
  });
});

describe("getPreparationStatus", () => {
  const [utxo] = getCardanoAccountFixture({ delegation: undefined }).cardanoResources.utxos;
  const accountWithAda = (...amounts: number[]) =>
    getCardanoAccountFixture({
      delegation: getDelegationFixture(),
      utxos: amounts.map(amount => ({ ...utxo, amount: new BigNumber(amount) })),
    });
  const statusWith = (fees: number, errors: Record<string, Error> = {}): TransactionStatus => ({
    errors,
    warnings: {},
    estimatedFees: new BigNumber(fees),
    amount: new BigNumber(0),
    totalSpent: new BigNumber(fees),
  });

  it("reports missing funds when the fee takes all the ADA", () => {
    const { errors } = getPreparationStatus(accountWithAda(0.6e6, 0.4e6), statusWith(1e6));

    expect(errors.amount).toBeInstanceOf(CardanoNotEnoughFunds);
  });

  it("keeps the status when ADA remains", () => {
    const status = statusWith(0.17e6);

    expect(getPreparationStatus(accountWithAda(1.2e6), status)).toBe(status);
  });

  it("keeps an earlier error", () => {
    const status = statusWith(1e6, { amount: new Error("other") });

    expect(getPreparationStatus(accountWithAda(1e6), status)).toBe(status);
  });
});
