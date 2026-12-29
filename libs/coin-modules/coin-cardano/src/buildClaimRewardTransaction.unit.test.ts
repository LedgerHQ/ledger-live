import { Transaction as TyphonTransaction, types as TyphonTypes } from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { buildOptimisticOperation } from "./buildOptimisticOperation";
import { buildTransaction } from "./buildTransaction";
import {
  CardanoClaimChangeTooLow,
  CardanoNoRewardsToClaim,
  CardanoNotEnoughFunds,
  CardanoVoteDelegationRequired,
} from "./errors";
import { getClaimAccountFixture, getClaimRewardTransactionFixture } from "./fixtures/claimReward";
import { getAccountStakeCredential } from "./logic";
import { mapTxToAccountOperation } from "./synchronisation";
import type { CardanoAccount, PaymentCredential, Token } from "./types";

const token = (seed: number): Token => ({
  policyId: seed.toString(16).padStart(56, "0"),
  assetName: "ab".repeat(32),
  amount: new BigNumber(1000),
});

const sum = (items: Array<{ amount: BigNumber }>) =>
  items.reduce((total, { amount }) => total.plus(amount), new BigNumber(0));

const build = (account: CardanoAccount) =>
  buildTransaction(account, getClaimRewardTransactionFixture());

const expectValidChange = (tx: TyphonTransaction, account: CardanoAccount) => {
  const outputs = tx.getOutputs();
  const { key } = account.cardanoResources.internalCredentials[0];

  expect(outputs.length).toBeGreaterThan(0);
  for (const output of outputs) {
    const { paymentCredential } = output.address as TyphonTypes.ShelleyAddress;
    expect(paymentCredential.hash.toString("hex")).toBe(key);
    expect(output.amount.gte(tx.calculateMinUtxoAmountBabbage(output))).toBe(true);
  }
  expect(sum(tx.getInputs()).plus(sum(tx.getWithdrawals()))).toEqual(
    sum(outputs).plus(tx.getFee()),
  );
  expect(tx.getFee().gte(tx.calculateFee())).toBe(true);
};

describe("claim reward transaction", () => {
  it("withdraws the full rewards, with no certificate and only a change output", async () => {
    const account = getClaimAccountFixture({ rewards: 5_123_456 });

    const tx = await build(account);

    const [withdrawal, ...otherWithdrawals] = tx.getWithdrawals();
    expect(otherWithdrawals).toEqual([]);
    expect(withdrawal.amount.toString()).toBe("5123456");
    expect(tx.getCertificates()).toEqual([]);
    expect(tx.getOutputs()).toHaveLength(1);
    expectValidChange(tx, account);
  });

  it("requires the payment and the stake signatures", async () => {
    const account = getClaimAccountFixture();
    const paymentKey = account.cardanoResources.utxos[0].paymentCredential.key;
    const stakeKey = getAccountStakeCredential(account.xpub as string, account.index).key;

    const tx = await build(account);

    expect([...tx.getRequiredWitnesses().keys()].sort()).toEqual([paymentKey, stakeKey].sort());
  });

  it.each([
    ["no rewards", { rewards: new BigNumber(0) }, CardanoNoRewardsToClaim],
    ["no vote delegation", { dRepHex: undefined }, CardanoVoteDelegationRequired],
  ])("refuses to build with %s", async (_name, delegation, expected) => {
    await expect(build(getClaimAccountFixture({ delegation }))).rejects.toBeInstanceOf(expected);
  });

  it("returns a change just above the minimum instead of adding it to the fee", async () => {
    const account = getClaimAccountFixture({ utxos: [{ amount: 1_000_000 }], rewards: 150_000 });

    const tx = await build(account);

    expect(tx.getFee().lt(200_000)).toBe(true);
    expectValidChange(tx, account);
  });

  it("adds inputs until the change is funded, and no more", async () => {
    const account = getClaimAccountFixture({
      utxos: [{ amount: 900_000 }, { amount: 1_000_000 }, { amount: 800_000 }],
      rewards: 1,
    });

    const tx = await build(account);

    expect(tx.getInputs().map(({ amount }) => amount.toNumber())).toEqual([1_000_000, 900_000]);
    expectValidChange(tx, account);
  });

  it("leaves token UTXOs unspent when ADA alone funds the change", async () => {
    const account = getClaimAccountFixture({
      utxos: [{ amount: 50e6, tokens: [token(1)] }, { amount: 3e6 }],
    });

    const tx = await build(account);

    expect(tx.getInputs()).toHaveLength(1);
    expect(tx.getInputs()[0].tokens).toEqual([]);
  });

  it("returns the tokens of a token UTXO that holds little ADA", async () => {
    const tokens = [{ ...token(1), assetName: "", amount: new BigNumber(1) }];
    const account = getClaimAccountFixture({
      utxos: [{ amount: 1_200_000, tokens }],
      rewards: 110_000,
    });

    const tx = await build(account);

    expect(tx.getOutputs().flatMap(output => output.tokens)).toEqual(tokens);
    expectValidChange(tx, account);
  });

  it("returns every token of several inputs, split over the outputs they need", async () => {
    const tokens = Array.from({ length: 120 }, (_, seed) => ({
      ...token(seed + 1),
      amount: new BigNumber(seed + 1),
    }));
    const shared = { ...token(1), amount: new BigNumber(500) };
    const account = getClaimAccountFixture({
      utxos: [
        { amount: 18.6e6, tokens: tokens.slice(0, 60) },
        { amount: 18.9e6, tokens: [...tokens.slice(60), shared] },
      ],
      rewards: 1,
    });
    const quantities = (items: Array<{ tokens: Token[] }>) =>
      items
        .flatMap(item => item.tokens)
        .reduce<Record<string, number>>((totals, { policyId, assetName, amount }) => {
          const id = policyId + assetName;
          return { ...totals, [id]: (totals[id] ?? 0) + amount.toNumber() };
        }, {});

    const tx = await build(account);

    expect(tx.getInputs()).toHaveLength(2);
    expect(tx.getOutputs()).toHaveLength(2);
    expect(quantities(tx.getOutputs())).toEqual(quantities(account.cardanoResources.utxos));
    expectValidChange(tx, account);
  });

  it("reports the ADA that a too low change must hold", async () => {
    const account = getClaimAccountFixture({ utxos: [{ amount: 1_000_000 }], rewards: 100_000 });

    const error = await build(account).catch(e => e);

    expect(error).toBeInstanceOf(CardanoClaimChangeTooLow);
    expect(Number(error.amount)).toBeGreaterThan(0.9);
    expect(Number(error.amount)).toBeLessThan(1);
  });

  it.each([
    ["no UTXO", { utxos: [] }],
    ["less ADA than the fee", { utxos: [{ amount: 100_000 }], rewards: 50_000 }],
    [
      "ADA for a fee without an output but not with one",
      { utxos: [{ amount: 100_000 }], rewards: 70_000 },
    ],
  ])("reports not enough funds with %s", async (_name, params) => {
    await expect(build(getClaimAccountFixture(params))).rejects.toBeInstanceOf(
      CardanoNotEnoughFunds,
    );
  });

  it("refuses a body above the size limit", async () => {
    const tokens = Array.from({ length: 300 }, (_, seed) => token(seed + 1));

    await expect(
      build(getClaimAccountFixture({ utxos: [{ amount: 100e6, tokens }] })),
    ).rejects.toThrow("Tx size limit");
  });

  it("gives the pending and the synced operation the same type, value, fee and rewards", async () => {
    const account = getClaimAccountFixture();
    const tx = await build(account);
    const stakeCredential = getAccountStakeCredential(account.xpub as string, account.index);
    const { externalCredentials, internalCredentials, protocolParams } = account.cardanoResources;
    const credentials = Object.fromEntries(
      [...externalCredentials, ...internalCredentials].map((c): [string, PaymentCredential] => [
        c.key,
        c,
      ]),
    );
    const toApi = ({ address, amount }: TyphonTypes.Input | TyphonTypes.Output) => ({
      address: address.getBech32(),
      value: amount.toString(),
      paymentKey: (address as TyphonTypes.ShelleyAddress).paymentCredential.hash.toString("hex"),
      tokens: [],
    });

    const pending = buildOptimisticOperation(account, tx, getClaimRewardTransactionFixture());
    const synced = mapTxToAccountOperation(
      {
        hash: pending.hash,
        fees: tx.getFee().toString(),
        timestamp: "2026-01-01T00:00:00.000Z",
        blockHeight: 1,
        inputs: tx.getInputs().map(i => ({ ...toApi(i), txId: i.txId, index: i.index })),
        outputs: tx.getOutputs().map(toApi),
        certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
        withdrawals: tx.getWithdrawals().map(({ amount }) => ({
          stakeCredential: { type: 0, key: stakeCredential.key },
          stakeHex: `e0${stakeCredential.key}`,
          amount: amount.toString(),
        })),
      },
      account.id,
      credentials,
      stakeCredential,
      [],
      { currency: account.currency } as Parameters<typeof mapTxToAccountOperation>[5],
      protocolParams,
    );

    const compared = ({ id, type, value, fee, extra }: typeof pending) => ({
      id,
      type,
      value,
      fee,
      extra,
    });
    expect(compared(pending)).toEqual(compared(synced));
    expect(pending.type).toBe("WITHDRAW_UNBONDED");
    expect(pending.value).toEqual(tx.getFee());
    expect(pending.extra.rewards).toMatch(/^5\s*ADA$/);
  });
});
