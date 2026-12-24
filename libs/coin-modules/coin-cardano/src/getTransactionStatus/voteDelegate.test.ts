import { FeeNotLoaded } from "@ledgerhq/ledger-wallet-framework/errors";
import type { Operation } from "@ledgerhq/types-live";
import { utils as TyphonUtils } from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { buildTransaction } from "../buildTransaction";
import {
  CardanoInvalidDRepId,
  CardanoNotEnoughFunds,
  CardanoStakeKeyDepositError,
  CardanoVoteDelegationUnchanged,
} from "../errors";
import { getCardanoAccountFixture } from "../fixtures/accounts";
import { getDelegationFixture } from "../fixtures/delegation";
import { getProtocolParamsFixture } from "../fixtures/protocolParams";
import {
  ABSTAIN_VOTE_TARGET,
  NO_CONFIDENCE_VOTE_TARGET,
  type VoteTarget,
} from "../logic/voteTarget";
import type { CardanoDelegation, Transaction } from "../types";
import { getVoteDelegateTransactionStatus } from "./voteDelegate";

jest.mock("../buildTransaction", () => {
  const actual = jest.requireActual("../buildTransaction");
  return { ...actual, buildTransaction: jest.fn(actual.buildTransaction) };
});

const mockedBuildTransaction = jest.mocked(buildTransaction);

const ONES = "11".repeat(28);
const KEY_DREP_ID = "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz";
const DEPOSIT = new BigNumber(getProtocolParamsFixture().stakeKeyDeposit);

const voteTx = (overrides: Partial<Transaction> = {}): Transaction => ({
  family: "cardano",
  recipient: "",
  amount: new BigNumber(0),
  fees: new BigNumber(180_000),
  mode: "voteDelegate",
  poolId: undefined,
  protocolParams: getProtocolParamsFixture(),
  voteTarget: { type: "drep", dRepId: KEY_DREP_ID },
  ...overrides,
});

const buildAccount = ({
  delegation,
  utxoAmount,
}: {
  delegation?: Partial<CardanoDelegation>;
  utxoAmount?: number;
}) => {
  const base = getCardanoAccountFixture({ delegation });
  const account = getCardanoAccountFixture({
    delegation,
    utxos: base.cardanoResources.utxos.map(u =>
      utxoAmount === undefined ? u : { ...u, amount: new BigNumber(utxoAmount) },
    ),
  });
  account.cardanoResources.protocolParams = getProtocolParamsFixture();
  return account;
};

const registered = getDelegationFixture();

describe("getVoteDelegateTransactionStatus", () => {
  beforeEach(() => {
    mockedBuildTransaction.mockClear();
  });

  it("reports the built fee, no deposit and no error when the stake key is registered", async () => {
    const status = await getVoteDelegateTransactionStatus(
      buildAccount({ delegation: registered }),
      voteTx(),
    );
    const built = await mockedBuildTransaction.mock.results[0].value;

    expect(status.errors).toEqual({});
    expect(status.warnings).toEqual({});
    expect(status.amount).toEqual(new BigNumber(0));
    expect(status.estimatedFees).toEqual(built.getFee());
    expect(status.deposit).toBeUndefined();
    expect(status.totalSpent).toEqual(status.estimatedFees);
  });

  it("reports the deposit apart from the fee and counts both in the total when the stake key is not registered", async () => {
    const status = await getVoteDelegateTransactionStatus(buildAccount({}), voteTx());

    expect(status.errors).toEqual({});
    expect(status.deposit).toEqual(DEPOSIT);
    expect(status.totalSpent).toEqual(status.estimatedFees.plus(DEPOSIT));
  });

  it.each([
    ["the fee would take all the ADA", registered, 1e6],
    ["the fee and the deposit would take all the ADA", undefined, 2.5e6],
  ])("reports CardanoNotEnoughFunds when %s", async (_name, delegation, utxoAmount) => {
    const status = await getVoteDelegateTransactionStatus(
      buildAccount({ utxoAmount, ...(delegation && { delegation }) }),
      voteTx(),
    );

    expect(status.errors.amount).toBeInstanceOf(CardanoNotEnoughFunds);
  });

  it.each([
    ["below the deposit", 1.5e6],
    ["between the deposit and the deposit plus the fee", 2.1e6],
  ])("reports CardanoStakeKeyDepositError when the balance is %s", async (_name, utxoAmount) => {
    const status = await getVoteDelegateTransactionStatus(
      buildAccount({ utxoAmount }),
      voteTx({ fees: new BigNumber(0) }),
    );

    expect(status.errors.amount).toBeInstanceOf(CardanoStakeKeyDepositError);
    expect(status.errors.fees).toBeUndefined();
  });

  it("reports no error when only token-bearing UTXOs together fund the token change and the deposit", async () => {
    const [base] = buildAccount({}).cardanoResources.utxos;
    const tokens = (hashByte: string, count: number) =>
      Array.from({ length: count }, (_, i) => ({
        policyId: hashByte.repeat(56),
        assetName: i.toString(16).padStart(64, "0"),
        amount: new BigNumber(1),
      }));
    const heavyTokens = tokens("a", 125);
    const heavyAmount = TyphonUtils.calculateMinUtxoAmountBabbage(
      {
        address: TyphonUtils.getAddressFromHex(Buffer.from(base.address, "hex")),
        amount: new BigNumber(45e15),
        tokens: heavyTokens,
      },
      new BigNumber(getProtocolParamsFixture().utxoCostPerByte),
    ).plus(1e6);
    const account = getCardanoAccountFixture({
      delegation: undefined,
      utxos: [
        { ...base, hash: "a".repeat(64), amount: heavyAmount, tokens: heavyTokens },
        { ...base, hash: "c".repeat(64), amount: new BigNumber(4e6), tokens: tokens("c", 1) },
      ],
    });
    account.cardanoResources.protocolParams = getProtocolParamsFixture();

    const status = await getVoteDelegateTransactionStatus(account, voteTx());

    expect(status.errors).toEqual({});
    expect(status.deposit).toEqual(DEPOSIT);
  });

  it("reports CardanoNotEnoughFunds when a registered key cannot pay the fee", async () => {
    const status = await getVoteDelegateTransactionStatus(
      buildAccount({ delegation: registered, utxoAmount: 0.1e6 }),
      voteTx({ fees: new BigNumber(0) }),
    );

    expect(status.errors.amount).toBeInstanceOf(CardanoNotEnoughFunds);
  });

  it("reports CardanoNotEnoughFunds, not a deposit error, when the size limit is reached", async () => {
    mockedBuildTransaction.mockRejectedValueOnce(
      new Error("Tx size limit reached, try spending lesser ADA/Tokens"),
    );

    const status = await getVoteDelegateTransactionStatus(buildAccount({}), voteTx());

    expect(status.errors.amount).toBeInstanceOf(CardanoNotEnoughFunds);
  });

  it("re-throws unexpected build errors", async () => {
    mockedBuildTransaction.mockRejectedValueOnce(new Error("Unexpected programming error"));

    await expect(
      getVoteDelegateTransactionStatus(buildAccount({ delegation: registered }), voteTx()),
    ).rejects.toThrow("Unexpected programming error");
  });

  it("requires the fees to be loaded", async () => {
    const status = await getVoteDelegateTransactionStatus(
      buildAccount({ delegation: registered }),
      voteTx({ fees: undefined }),
    );

    expect(status.errors.fees).toBeInstanceOf(FeeNotLoaded);
  });

  it.each([
    ["no target", undefined],
    ["an invalid DRep ID", { type: "drep", dRepId: "drep1invalid" } as VoteTarget],
  ])("reports CardanoInvalidDRepId for %s and does not build", async (_name, voteTarget) => {
    const status = await getVoteDelegateTransactionStatus(
      buildAccount({ delegation: registered }),
      voteTx({ voteTarget }),
    );

    expect(status.errors.voteTarget).toBeInstanceOf(CardanoInvalidDRepId);
    expect(mockedBuildTransaction).not.toHaveBeenCalled();
  });

  it.each<[string, VoteTarget, string]>([
    ["DRep", { type: "drep", dRepId: KEY_DREP_ID }, `22${ONES}`],
    [
      "DRep, reported in uppercase",
      { type: "drep", dRepId: KEY_DREP_ID },
      `22${ONES}`.toUpperCase(),
    ],
    ["Always Abstain", ABSTAIN_VOTE_TARGET, "2"],
    ["Always No Confidence", NO_CONFIDENCE_VOTE_TARGET, "3"],
  ])(
    "warns when the target is the current vote delegation (%s)",
    async (_name, voteTarget, dRepHex) => {
      const status = await getVoteDelegateTransactionStatus(
        buildAccount({ delegation: { ...registered, dRepHex } }),
        voteTx({ voteTarget }),
      );

      expect(status.warnings.voteTarget).toBeInstanceOf(CardanoVoteDelegationUnchanged);
      expect(status.errors).toEqual({});
    },
  );

  it("does not warn for the current DRep when it registered again after the vote", async () => {
    const voteTarget: VoteTarget = { type: "drep", dRepId: KEY_DREP_ID };
    const account = buildAccount({
      delegation: {
        ...registered,
        dRepHex: `22${ONES}`,
        dRepRetired: false,
        dRepRegisteredAt: "2026-08-11T12:33:00.000Z",
      },
    });
    const vote = { date: new Date("2026-06-01T00:00:00.000Z"), extra: { voteTarget } };

    const status = await getVoteDelegateTransactionStatus(
      { ...account, operations: [vote as unknown as Operation] },
      voteTx({ voteTarget }),
    );

    expect(status.warnings).toEqual({});
  });

  it("does not warn when the target differs from the current vote delegation", async () => {
    const status = await getVoteDelegateTransactionStatus(
      buildAccount({ delegation: { ...registered, dRepHex: "2" } }),
      voteTx({ voteTarget: NO_CONFIDENCE_VOTE_TARGET }),
    );

    expect(status.warnings).toEqual({});
  });
});
