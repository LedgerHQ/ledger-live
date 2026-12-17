import { getAccountTransactions, type AlgoTransaction } from "@ledgerhq/coin-algorand/network";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { Operation } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { adaptCoreOperationToLiveOperation } from "../../../bridge/generic-coin-framework/utils";
import { ASA_ID, asaToken } from "../__mocks__/asa.mock";
import {
  ALICE,
  context,
  makeAssetTransfer,
  makePayment,
  makeTransaction,
} from "../__mocks__/transaction.mock";
import { createLocalAlgorandApi } from "../coinModuleApi";
import algorandBridgeApi, {
  adaptOperations,
  computeIntentType,
  describeOptimisticOperation,
  getAssetFromToken,
  getTokenFromAsset,
} from "./api";

jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore", () => ({
  getCryptoAssetsStore: jest.fn(),
}));
jest.mock("@ledgerhq/coin-algorand/network", () => {
  return {
    ...jest.requireActual("@ledgerhq/coin-algorand/network"),
    getAccountTransactions: jest.fn(),
  };
});

const OWNER = "OWNER_ADDRESS";
const BOB = "BOB_ADDRESS";
const CAROL = "CAROL_ADDRESS";
const CREATOR = "CREATOR_ADDRESS";
const APP = "APP_ADDRESS";
const OTHER_APP = "OTHER_APP_ADDRESS";
const ACCOUNT_ID = `js:2:algorand:${ALICE}:`;

async function syncOperations(transactions: AlgoTransaction[]): Promise<Operation[]> {
  jest.mocked(getAccountTransactions).mockResolvedValue({ transactions, nextToken: undefined });
  const api = createLocalAlgorandApi("algorand");
  const page = await api.listOperations(context, ALICE, { minHeight: 0, order: "desc" });

  const feesPayerRule = algorandBridgeApi.excludesFeesPaidByOthers
    ? { accountAddress: ALICE }
    : undefined;

  const operations = page.items.map(item => {
    return adaptCoreOperationToLiveOperation(ACCOUNT_ID, item, undefined, feesPayerRule);
  });

  return adaptOperations(ALICE, operations);
}

describe("Algorand bridge api", () => {
  const findTokenById = jest.fn();

  beforeEach(() => {
    findTokenById
      .mockReset()
      .mockImplementation(async (id: string) => (id === asaToken.id ? asaToken : undefined));
    jest.mocked(getCryptoAssetsStore).mockReturnValue({
      findTokenById,
    } as unknown as ReturnType<typeof getCryptoAssetsStore>);
  });

  it("maps an ASA token to its asset id, owned by the holder, and back", async () => {
    const asset = getAssetFromToken(asaToken, OWNER);

    expect(asset).toEqual({ type: "asa", assetReference: ASA_ID, assetOwner: OWNER });
    await expect(getTokenFromAsset(asset)).resolves.toBe(asaToken);
  });

  it("finds the token of an asset typed with the generic token type", async () => {
    const asset = { type: "token", assetReference: ASA_ID, assetOwner: OWNER };

    await expect(getTokenFromAsset(asset)).resolves.toBe(asaToken);
  });

  it("does not look for a token for the native asset", async () => {
    await expect(getTokenFromAsset({ type: "native" })).resolves.toBeUndefined();
    expect(findTokenById).toHaveBeenCalledTimes(0);
  });

  it.each([
    ["send", "send"],
    [undefined, "send"],
    ["optIn", "optIn"],
  ])("maps the %s mode to the %s intent type", (mode, intentType) => {
    expect(computeIntentType({ mode })).toBe(intentType);
  });

  it("rejects the claimReward mode, which only the legacy bridge supports", () => {
    expect(() => computeIntentType({ mode: "claimReward" })).toThrow(
      "Unsupported Algorand transaction mode: claimReward",
    );
  });

  it("types the pending operation of an opt-in as OPT_IN", () => {
    expect(describeOptimisticOperation("optIn")).toEqual({ type: "OPT_IN" });
    expect(describeOptimisticOperation("send")).toBeUndefined();
  });

  it("lists every held ASA in the balance, so a token list update does not resync from scratch", () => {
    expect(algorandBridgeApi).toMatchObject({
      balanceListsEveryToken: true,
      dropsMissingTokens: true,
    });
  });
});

describe("Algorand synced operations", () => {
  it("shows an opt-in as one native operation worth the fee, with its asset id", async () => {
    const operations = await syncOperations([makeAssetTransfer({ to: ALICE, amount: 0 })]);

    expect(operations).toEqual([
      expect.objectContaining({
        type: "OPT_IN",
        value: new BigNumber(1000),
        recipients: [ALICE],
        extra: { ledgerOpType: "OPT_IN", feePayer: ALICE, assetId: ASA_ID },
      }),
    ]);
  });

  it("sends an opt-out to the receiver and the close-to address of the transaction", async () => {
    const operations = await syncOperations([
      makeAssetTransfer({ to: CREATOR, amount: 0, closeTo: BOB, closeAmount: 50 }),
    ]);

    expect(operations).toEqual([
      expect.objectContaining({
        type: "OPT_OUT",
        value: new BigNumber(1000),
        recipients: [CREATOR, BOB],
      }),
    ]);
  });

  it("keeps the rewards of an opt-in as their own operation", async () => {
    const optIn = makeAssetTransfer({ to: ALICE, amount: 0, senderRewards: new BigNumber(300) });
    const operations = await syncOperations([optIn]);

    expect(operations.map(({ type, value }) => [type, value.toNumber()])).toEqual([
      ["OPT_IN", 1000],
      ["REWARD", 300],
    ]);
  });

  it("values an opt-in at 0 when another account paid its fee", async () => {
    const optIn = makeAssetTransfer({
      to: ALICE,
      amount: 0,
      id: "ROOT-inner-0",
      rootId: "ROOT",
      feesPayer: BOB,
    });

    const operations = await syncOperations([optIn]);

    expect(operations).toEqual([
      expect.objectContaining({
        type: "OPT_IN",
        value: new BigNumber(0),
        extra: expect.objectContaining({ assetId: ASA_ID }),
      }),
    ]);
  });

  it("charges the fee once when an app call opts the account in several times", async () => {
    const appCall = makeTransaction({ id: "ROOT", rootId: "ROOT", type: "appl" });
    const optIn = makeAssetTransfer({ to: ALICE, amount: 0, id: "ROOT-inner-0", rootId: "ROOT" });
    const otherOptIn = { ...optIn, id: "ROOT-inner-1" };

    const operations = await syncOperations([appCall, optIn, otherOptIn]);

    expect(operations).toEqual([
      expect.objectContaining({ type: "OPT_IN", value: new BigNumber(1000) }),
    ]);
  });

  it("charges the fee of an app call and sums the payments it sends back", async () => {
    const appCall = makeTransaction({
      id: "ROOT",
      rootId: "ROOT",
      type: "appl",
      fee: new BigNumber(9000),
    });

    const refund = makePayment({
      id: "ROOT-inner-0",
      rootId: "ROOT",
      senderAddress: APP,
      fee: new BigNumber(9000),
      to: ALICE,
      amount: 498742,
    });

    const otherRefund = makePayment({
      id: "ROOT-inner-1",
      rootId: "ROOT",
      senderAddress: OTHER_APP,
      fee: new BigNumber(9000),
      to: ALICE,
      amount: 1258,
    });

    const operations = await syncOperations([appCall, refund, otherRefund]);

    expect(operations).toEqual([
      expect.objectContaining({
        type: "FEES",
        value: new BigNumber(9000),
        senders: [ALICE],
        recipients: [],
      }),
      expect.objectContaining({
        type: "IN",
        value: new BigNumber(500000),
        senders: [APP, OTHER_APP],
      }),
    ]);
  });

  it("leaves out a fee another account paid, and the empty payments it leaves", async () => {
    const paidByBob = { feesPayer: BOB, fee: new BigNumber(786000) };

    const transfer = makePayment({
      ...paidByBob,
      id: "ROOT-inner-0",
      rootId: "ROOT",
      to: CAROL,
      amount: 302000,
    });

    const empty = makePayment({
      ...paidByBob,
      id: "OTHER-inner-0",
      rootId: "OTHER",
      to: CAROL,
      amount: 0,
    });

    const operations = await syncOperations([transfer, empty]);

    expect(operations).toEqual([
      expect.objectContaining({ type: "OUT", hash: "ROOT", value: new BigNumber(302000) }),
    ]);
  });

  it("keeps an empty payment whose fee the account paid, even a fee of 0", async () => {
    const pooled = makePayment({ fee: new BigNumber(0), to: CAROL, amount: 0 });

    const operations = await syncOperations([pooled]);

    expect(operations).toEqual([
      expect.objectContaining({ type: "OUT", value: new BigNumber(0), recipients: [CAROL] }),
    ]);
  });

  it("sums a payment and its close-to into one operation", async () => {
    const closing = makePayment({
      senderAddress: BOB,
      feesPayer: BOB,
      to: ALICE,
      amount: 688,
      closeTo: ALICE,
      closeAmount: 688671682,
    });

    const operations = await syncOperations([closing]);

    expect(operations).toEqual([
      expect.objectContaining({
        type: "IN",
        value: new BigNumber(688672370),
        recipients: [ALICE],
      }),
    ]);
  });

  it("charges the fee once when the account sends several legs of one transaction", async () => {
    const closing = makePayment({ to: BOB, amount: 1000, closeTo: CAROL, closeAmount: 5000 });
    const operations = await syncOperations([closing]);

    expect(operations).toEqual([
      expect.objectContaining({
        type: "OUT",
        value: new BigNumber(7000),
        recipients: [BOB, CAROL],
      }),
    ]);
  });

  it("the live-common wrapper stores the note of a synced operation as base64 text, like legacy (LIVE-35921)", async () => {
    const payment = makePayment({ note: "aGVsbG8=", to: BOB, amount: 1000 });

    const operations = await syncOperations([payment]);

    expect(operations).toEqual([
      expect.objectContaining({
        extra: expect.objectContaining({
          memo: "aGVsbG8=",
        }),
      }),
    ]);
  });
});
