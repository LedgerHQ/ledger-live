import type { Operation } from "@ledgerhq/types-live";
import { getCardanoAccountFixture } from "../fixtures/accounts";
import { getDelegationFixture } from "../fixtures/delegation";
import type { CardanoDelegation } from "../types";
import { getVoteDelegationEffect, isVoteAlreadyInForce } from "./voteDelegationEffect";
import { ABSTAIN_VOTE_TARGET, type VoteTarget } from "./voteTarget";

const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";
const DREP: VoteTarget = {
  type: "drep",
  dRepId: "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx",
};
const OTHER_DREP: VoteTarget = {
  type: "drep",
  dRepId: "drep1y2fuq57as394eh7674mux3gpc6u8vqh8a7yfyd5p0npmnwg4aj6j8",
};

const REGISTERED_AT = "2026-08-11T12:33:00.000Z";
const BEFORE_REGISTRATION = "2026-06-01T00:00:00.000Z";
const AFTER_REGISTRATION = "2026-09-21T18:17:19.000Z";

const vote = (date: string, voteTarget: VoteTarget = DREP, hasFailed = false) =>
  ({ date: new Date(date), hasFailed, extra: { voteTarget } }) as unknown as Operation;

const payment = (date: string) => ({ date: new Date(date), extra: {} }) as unknown as Operation;

const effectOf = (delegation: Partial<CardanoDelegation>, operations: Operation[] = []) =>
  getVoteDelegationEffect({
    ...getCardanoAccountFixture({ delegation: getDelegationFixture(delegation) }),
    operations,
  });

const registeredDRep = {
  dRepHex: DREP_HEX,
  dRepRetired: false,
  dRepRegisteredAt: REGISTERED_AT,
};

describe("getVoteDelegationEffect", () => {
  describe("effective", () => {
    it.each([
      ["Always Abstain", "2"],
      ["Always No Confidence", "3"],
    ])("is effective for %s, whatever the history", (_name, dRepHex) => {
      expect(effectOf({ dRepHex })).toBe("effective");
    });

    it("is effective for a vote cast after the DRep registered", () => {
      expect(effectOf(registeredDRep, [vote(AFTER_REGISTRATION)])).toBe("effective");
    });

    it("is effective for a DRep that registers and votes for itself in one transaction", () => {
      expect(effectOf(registeredDRep, [vote(REGISTERED_AT)])).toBe("effective");
    });

    it("is effective for a vote cast again after the DRep retired and registered again", () => {
      const operations = [vote(AFTER_REGISTRATION), vote(BEFORE_REGISTRATION)];

      expect(effectOf(registeredDRep, operations)).toBe("effective");
    });
  });

  describe("not effective", () => {
    it("is not effective without a delegation", () => {
      const account = getCardanoAccountFixture({});
      account.cardanoResources.delegation = undefined;

      expect(getVoteDelegationEffect(account)).toBe("notEffective");
    });

    it("is not effective for a staked account without a vote delegation", () => {
      expect(effectOf({ dRepHex: undefined })).toBe("notEffective");
    });

    it.each([
      ["with the vote in history", [vote(BEFORE_REGISTRATION)]],
      ["with no vote in history", []],
    ])("is not effective for a retired DRep, %s", (_name, operations) => {
      expect(effectOf({ ...registeredDRep, dRepRetired: true }, operations)).toBe("notEffective");
    });

    it("is not effective for a vote older than the DRep's new registration after a retirement", () => {
      const operations = [payment(AFTER_REGISTRATION), vote(BEFORE_REGISTRATION)];

      expect(effectOf(registeredDRep, operations)).toBe("notEffective");
    });

    it("ignores a failed vote cast after the new registration", () => {
      const operations = [vote(AFTER_REGISTRATION, DREP, true), vote(BEFORE_REGISTRATION)];

      expect(effectOf(registeredDRep, operations)).toBe("notEffective");
    });
  });

  describe("unknown", () => {
    const votedAfter = [vote(AFTER_REGISTRATION)];

    it("is unknown when the DRep lookup gave no answer", () => {
      expect(effectOf({ dRepHex: DREP_HEX }, votedAfter)).toBe("unknown");
    });

    it("is unknown when only the DRep's retirement is unknown", () => {
      const { dRepRetired: _, ...withoutRetirement } = registeredDRep;

      expect(effectOf(withoutRetirement, votedAfter)).toBe("unknown");
    });

    it("is unknown when the DRep has no registration date", () => {
      expect(effectOf({ dRepHex: DREP_HEX, dRepRetired: false }, votedAfter)).toBe("unknown");
    });

    it("is unknown for a delegation this code cannot read", () => {
      expect(effectOf({ ...registeredDRep, dRepHex: "zz" }, votedAfter)).toBe("unknown");
    });

    it("is unknown when the history holds no vote", () => {
      expect(effectOf(registeredDRep, [payment(AFTER_REGISTRATION)])).toBe("unknown");
    });

    it.each([
      ["another DRep", OTHER_DREP],
      ["Always Abstain", ABSTAIN_VOTE_TARGET],
    ])("is unknown when the latest vote in history is for %s", (_name, target) => {
      const operations = [vote(AFTER_REGISTRATION, target), vote(BEFORE_REGISTRATION)];

      expect(effectOf(registeredDRep, operations)).toBe("unknown");
    });

    it.each([
      ["cardano", "2025-01-29T21:44:50.000Z", "unknown"],
      ["cardano", "2025-01-29T21:44:51.000Z", "notEffective"],
      ["cardano_testnet", "2024-11-21T23:59:59.000Z", "unknown"],
      ["cardano_testnet", "2024-11-22T00:00:00.000Z", "notEffective"],
    ])(
      "on %s, answers for an older vote by whether the DRep registered before protocol 10 (%s: %s)",
      (currencyId, dRepRegisteredAt, expected) => {
        const account = getCardanoAccountFixture({
          delegation: getDelegationFixture({ ...registeredDRep, dRepRegisteredAt }),
        });

        expect(
          getVoteDelegationEffect({
            ...account,
            currency: { ...account.currency, id: currencyId } as typeof account.currency,
            operations: [vote("2024-10-01T00:00:00.000Z")],
          }),
        ).toBe(expected);
      },
    );
  });
});

describe("isVoteAlreadyInForce", () => {
  const isInForce = (
    target: VoteTarget,
    delegation: Partial<CardanoDelegation>,
    operations: Operation[] = [],
  ) =>
    isVoteAlreadyInForce(
      {
        ...getCardanoAccountFixture({ delegation: getDelegationFixture(delegation) }),
        operations,
      },
      target,
    );

  it("is true for the DRep of an effective vote", () => {
    expect(isInForce(DREP, registeredDRep, [vote(AFTER_REGISTRATION)])).toBe(true);
  });

  it("is true for the current DRep when the effect of the vote is unknown", () => {
    expect(isInForce(DREP, { dRepHex: DREP_HEX })).toBe(true);
  });

  it("is false for the current DRep when it registered again after the vote", () => {
    expect(isInForce(DREP, registeredDRep, [vote(BEFORE_REGISTRATION)])).toBe(false);
  });

  it("is false for another DRep", () => {
    expect(isInForce(OTHER_DREP, registeredDRep, [vote(AFTER_REGISTRATION)])).toBe(false);
  });
});
