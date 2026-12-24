import { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import getDeviceTransactionConfig from "./deviceTransactionConfig";
import type { VoteTarget } from "./logic/voteTarget";

describe("getDeviceTransactionConfig", () => {
  const mockAccount: Account = {
    type: "Account",
    currency: {
      id: "cardano",
      family: "cardano",
      units: [{ code: "ADA", magnitude: 6 }],
    },
    cardanoResources: {
      protocolParams: {
        utxoCostPerByte: "4310",
      },
    },
  } as any;

  it("should return fields for send transaction with fees", async () => {
    const result = await getDeviceTransactionConfig({
      account: mockAccount,
      parentAccount: null,
      transaction: {
        mode: "send",
        amount: new BigNumber(1000000),
        fees: new BigNumber(170000),
        recipient: "addr_test1qz",
      } as any,
      status: {} as any,
    });

    expect(result.length).toBeGreaterThan(0);
    expect(result).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: "text", label: "Transaction Fee" })]),
    );
  });

  it("shows only the fee of the built body for a reward claim", async () => {
    const result = await getDeviceTransactionConfig({
      account: mockAccount,
      parentAccount: null,
      transaction: { mode: "claimReward", fees: new BigNumber(1) } as any,
      status: { estimatedFees: new BigNumber(170000) } as any,
    });

    expect(result).toEqual([
      { type: "text", label: "Transaction Fee", value: expect.stringMatching(/^0\.17\s*ADA$/) },
    ]);
  });

  describe("vote delegation", () => {
    const xpub =
      "2b7203eaac6970424a3c03c6523d73d5c5c8608bbdb2da6cac0fa818a550070226ff4d533833edaf32c8153559089195376128ae9f533a5e89fc4c256a50f6df";
    const KEY_DREP_ID = "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz";
    const voteAccount = (registered: boolean) =>
      ({
        ...mockAccount,
        xpub,
        index: 0,
        cardanoResources: {
          ...(mockAccount as any).cardanoResources,
          delegation: registered ? { status: true } : undefined,
        },
      }) as any;
    const voteTx = (voteTarget: VoteTarget) =>
      ({
        mode: "voteDelegate",
        amount: new BigNumber(0),
        fees: new BigNumber(170000),
        protocolParams: { stakeKeyDeposit: "2000000" },
        voteTarget,
      }) as any;

    it.each<[string, VoteTarget, string]>([
      [
        "a DRep, in canonical CIP-129 form",
        { type: "drep", dRepId: KEY_DREP_ID.toUpperCase() },
        KEY_DREP_ID,
      ],
      ["Always Abstain", { type: "abstain" }, "Abstain"],
      ["Always No Confidence", { type: "noConfidence" }, "No Confidence"],
    ])("shows the staking key and %s", async (_name, voteTarget, dRepLabel) => {
      const result = await getDeviceTransactionConfig({
        account: voteAccount(true),
        parentAccount: null,
        transaction: voteTx(voteTarget),
        status: { estimatedFees: new BigNumber(170000) } as any,
      });

      expect(result).toEqual([
        { type: "text", label: "Transaction Fee", value: expect.stringMatching(/^0\.17\s*ADA$/) },
        { type: "text", label: "Staking key", value: "1852'/1815'/0'/2/0" },
        { type: "text", label: "DRep", value: dRepLabel },
      ]);
    });

    it("shows the deposit the status reports", async () => {
      const result = await getDeviceTransactionConfig({
        account: voteAccount(false),
        parentAccount: null,
        transaction: voteTx({ type: "abstain" }),
        status: { estimatedFees: new BigNumber(170000), deposit: new BigNumber(2000000) } as any,
      });

      expect(result.map(f => f.label)).toEqual([
        "Transaction Fee",
        "Staking key",
        "Deposit",
        "DRep",
      ]);
      expect(result[2]).toEqual({
        type: "text",
        label: "Deposit",
        value: expect.stringMatching(/^2\s*ADA$/),
      });
    });

    it("shows the fee of the body the status built, not a stale transaction fee", async () => {
      const result = await getDeviceTransactionConfig({
        account: voteAccount(true),
        parentAccount: null,
        transaction: voteTx({ type: "abstain" }),
        status: { estimatedFees: new BigNumber(500000) } as any,
      });

      expect(result[0]).toEqual({
        type: "text",
        label: "Transaction Fee",
        value: expect.stringMatching(/^0\.5\s*ADA$/),
      });
    });
  });
});
