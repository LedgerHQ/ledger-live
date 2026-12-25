import BigNumber from "bignumber.js";
import { CryptoCurrencyIdSchema, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account, Operation, SwapOperation, TokenAccount } from "@ledgerhq/types-live";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { genAccount } from "../../mock/account";
import { genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { TokenCurrencyIdSchema } from "@domain/entity-currency-token";
import getCompleteSwapHistory from "./getCompleteSwapHistory";

const findTokenById = jest.fn();

setCryptoAssetsStore({
  findTokenById,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});

const ethereum = getCryptoCurrencyById("ethereum");

const makeTokenCurrency = (id: string): TokenCurrency => ({
  type: "TokenCurrency",
  id: TokenCurrencyIdSchema.parse(id),
  name: "Mock Token",
  ticker: "MTK",
  contractAddress: "0x0000000000000000000000000000000000000001",
  parentCurrencyId: CryptoCurrencyIdSchema.parse("ethereum"),
  tokenType: "erc20",
  units: [{ name: "MTK", code: "MTK", magnitude: 18 }],
});

const makeSwapOperation = (
  receiverAccountId: string,
  operation: Operation,
  tokenId?: string,
): SwapOperation => ({
  provider: "changelly",
  swapId: "swap-id-1",
  receiverAccountId,
  operationId: operation.id,
  fromAmount: new BigNumber(1),
  toAmount: new BigNumber(1),
  status: "completed",
  tokenId,
});

const makeOperation = (
  overrides: Pick<Operation, "id" | "hash" | "type" | "value" | "accountId"> & Partial<Operation>,
): Operation => ({
  fee: new BigNumber(0),
  senders: [],
  recipients: [],
  blockHeight: 1,
  blockHash: "0xblock",
  date: new Date("2026-01-02T03:04:05.000Z"),
  extra: {},
  ...overrides,
});

describe("getCompleteSwapHistory", () => {
  beforeEach(() => findTokenById.mockReset().mockResolvedValue(undefined));

  it("returns valid swaps and keeps resolved sender parent account", async () => {
    const senderParent = genAccount("sender-parent", { operationsSize: 1, currency: ethereum });
    const senderToken = genTokenAccount(0, senderParent, makeTokenCurrency("mock:token:sender"));
    const receiverAccount = genAccount("receiver-account-valid", { operationsSize: 0 });
    const operation = senderToken.operations[0];

    const senderTokenWithSwapHistory: TokenAccount = {
      ...senderToken,
      operations: [operation],
      pendingOperations: [],
      swapHistory: [makeSwapOperation(receiverAccount.id, operation)],
    };

    const result = await getCompleteSwapHistory([
      senderTokenWithSwapHistory,
      senderParent,
      receiverAccount,
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].data).toHaveLength(1);
    expect(result[0].data[0].fromParentAccount?.id).toBe(senderParent.id);
    expect(result[0].data[0].toAccount.id).toBe(receiverAccount.id);
  });

  describe("the received token", () => {
    const receiverParent = genAccount("token-receiver", { operationsSize: 0, currency: ethereum });
    const token = makeTokenCurrency("mock:token:received");
    const receiverToken = genTokenAccount(0, receiverParent, token);
    const bitcoinReceiver: Account = {
      ...genAccount("btc-receiver", {
        operationsSize: 0,
        currency: getCryptoCurrencyById("bitcoin"),
      }),
      id: "js:2:bitcoin:xpub6legacy:native_segwit",
    };

    const makeSender = (receiverAccountId: string, tokenId: string): Account => {
      const sender = genAccount("token-sender", { operationsSize: 1, currency: ethereum });
      return {
        ...sender,
        swapHistory: [makeSwapOperation(receiverAccountId, sender.operations[0], tokenId)],
      };
    };

    it.each([
      ["main", bitcoinReceiver],
      ["token", receiverToken],
    ])(
      "never looks up a token by account id for a swap saved with its receiving %s account id as token id",
      async (_, receiver) => {
        const sender = makeSender(receiver.id, receiver.id);

        const [section] = await getCompleteSwapHistory([sender, receiverParent, receiver]);

        expect(section.data[0].toAccount.id).toBe(receiver.id);
        expect(findTokenById).not.toHaveBeenCalled();
      },
    );

    it("shows a token account that does not exist yet for a swap saved with its token id", async () => {
      findTokenById.mockResolvedValue(token);
      const sender = makeSender(receiverParent.id, token.id);

      const [section] = await getCompleteSwapHistory([sender, receiverParent]);

      expect(section.data[0].toAccount).toMatchObject({ type: "TokenAccount", token });
      expect(section.data[0].toParentAccount?.id).toBe(receiverParent.id);
      expect(section.data[0].toExists).toBe(false);
    });
  });

  it("derives finalAmount for a finished DEX swap from the receiving token account IN operation", async () => {
    const txHash = "0xdextokenhash";
    const senderParent = genAccount("dex-token-sender", { operationsSize: 0, currency: ethereum });
    const receiverParent = genAccount("dex-token-receiver", {
      operationsSize: 0,
      currency: ethereum,
    });
    const receiverToken = genTokenAccount(
      0,
      receiverParent,
      makeTokenCurrency("mock:token:dex-receiver"),
    );

    const sender: Account = {
      ...senderParent,
      operations: [
        makeOperation({
          id: `${senderParent.id}-${txHash}-OUT`,
          hash: txHash,
          type: "OUT",
          value: new BigNumber(1),
          accountId: senderParent.id,
        }),
      ],
      pendingOperations: [],
      swapHistory: [
        {
          provider: "uniswap",
          swapId: "dex-swap-1",
          receiverAccountId: receiverToken.id,
          operationId: `dex-swap-1-${txHash}-OUT`,
          fromAmount: new BigNumber(1),
          toAmount: new BigNumber("200000"),
          status: "finished",
        },
      ],
    };
    const receiver: TokenAccount = {
      ...receiverToken,
      operations: [
        makeOperation({
          id: `${receiverToken.id}-${txHash}-IN`,
          hash: txHash,
          type: "IN",
          value: new BigNumber("250000"),
          accountId: receiverToken.id,
        }),
      ],
      pendingOperations: [],
    };

    const result = await getCompleteSwapHistory([sender, receiverParent, receiver]);

    expect(result[0].data[0].finalAmount?.toString()).toBe("250000");
  });

  it("derives finalAmount for a finished DEX swap from a native receive internal operation", async () => {
    const txHash = "0xdexnativehash";
    const senderParent = genAccount("dex-native-sender", { operationsSize: 0, currency: ethereum });
    const receiver = genAccount("dex-native-receiver", { operationsSize: 0, currency: ethereum });

    const receiverWithReceive: Account = {
      ...receiver,
      operations: [
        makeOperation({
          id: `${receiver.id}-${txHash}-OUT`,
          hash: txHash,
          type: "OUT",
          value: new BigNumber("21000"),
          accountId: receiver.id,
          internalOperations: [
            makeOperation({
              id: `${receiver.id}-${txHash}-i0-IN`,
              hash: txHash,
              type: "IN",
              value: new BigNumber("500000"),
              accountId: receiver.id,
            }),
          ],
        }),
      ],
      pendingOperations: [],
    };
    const sender: Account = {
      ...senderParent,
      operations: [
        makeOperation({
          id: `${senderParent.id}-${txHash}-OUT`,
          hash: txHash,
          type: "OUT",
          value: new BigNumber(1),
          accountId: senderParent.id,
        }),
      ],
      pendingOperations: [],
      swapHistory: [
        {
          provider: "uniswap",
          swapId: "dex-native-1",
          receiverAccountId: receiver.id,
          operationId: `dex-native-1-${txHash}-OUT`,
          fromAmount: new BigNumber(1),
          toAmount: new BigNumber("400000"),
          status: "finished",
        },
      ],
    };

    const result = await getCompleteSwapHistory([sender, receiverWithReceive]);

    expect(result[0].data[0].finalAmount?.toString()).toBe("500000");
  });

  it("leaves finalAmount undefined for a DEX swap when the receive operation has not synced yet", async () => {
    const txHash = "0xdexpendinghash";
    const senderParent = genAccount("dex-missing-sender", {
      operationsSize: 0,
      currency: ethereum,
    });
    const receiverParent = genAccount("dex-missing-receiver", {
      operationsSize: 0,
      currency: ethereum,
    });
    const receiverToken = genTokenAccount(
      0,
      receiverParent,
      makeTokenCurrency("mock:token:dex-missing"),
    );

    const sender: Account = {
      ...senderParent,
      operations: [
        makeOperation({
          id: `${senderParent.id}-${txHash}-OUT`,
          hash: txHash,
          type: "OUT",
          value: new BigNumber(1),
          accountId: senderParent.id,
        }),
      ],
      pendingOperations: [],
      swapHistory: [
        {
          provider: "uniswap",
          swapId: "dex-missing-1",
          receiverAccountId: receiverToken.id,
          operationId: `dex-missing-1-${txHash}-OUT`,
          fromAmount: new BigNumber(1),
          toAmount: new BigNumber("200000"),
          status: "finished",
        },
      ],
    };
    const receiver: TokenAccount = {
      ...receiverToken,
      operations: [],
      pendingOperations: [],
    };

    const result = await getCompleteSwapHistory([sender, receiverParent, receiver]);

    expect(result[0].data[0].finalAmount).toBeUndefined();
  });

  it("keeps the persisted (CEX) finalAmount and converts it to atomic units", async () => {
    const txHash = "0xcexhash";
    const senderParent = genAccount("cex-sender", { operationsSize: 0, currency: ethereum });
    const receiverParent = genAccount("cex-receiver", { operationsSize: 0, currency: ethereum });
    const receiverToken = genTokenAccount(0, receiverParent, makeTokenCurrency("mock:token:cex"));

    const sender: Account = {
      ...senderParent,
      operations: [
        makeOperation({
          id: "cex-operation-id",
          hash: txHash,
          type: "OUT",
          value: new BigNumber(1),
          accountId: senderParent.id,
        }),
      ],
      pendingOperations: [],
      swapHistory: [
        {
          provider: "changelly",
          swapId: "cex-swap",
          receiverAccountId: receiverToken.id,
          operationId: "cex-operation-id",
          fromAmount: new BigNumber(1),
          toAmount: new BigNumber("200000"),
          finalAmount: new BigNumber("0.003"),
          status: "finished",
        },
      ],
    };
    const receiver: TokenAccount = {
      ...receiverToken,
      operations: [],
      pendingOperations: [],
    };

    const result = await getCompleteSwapHistory([sender, receiverParent, receiver]);

    expect(result[0].data[0].finalAmount?.toString()).toBe("3000000000000000");
  });

  describe("an entry held by the receiving account (perps withdraw)", () => {
    const txHash = "0xpayouthash";
    const source = genAccount("withdraw-source", { operationsSize: 0, currency: ethereum });
    const submittedAt = new Date("2026-01-01T10:00:00.000Z");
    const makeReceiver = (operationId: string, status = "pending"): Account => {
      const receiver = genAccount("withdraw-receiver", { operationsSize: 0, currency: ethereum });
      const payout = makeOperation({
        id: `${receiver.id}-${txHash}-IN`,
        hash: txHash,
        type: "IN",
        value: new BigNumber(1),
        accountId: receiver.id,
      });
      return {
        ...receiver,
        operations: [payout],
        pendingOperations: [],
        swapHistory: [
          {
            ...makeSwapOperation(receiver.id, payout),
            operationId,
            status,
            fromAccountId: source.id,
            createdAt: submittedAt.getTime(),
          },
        ],
      };
    };

    it("shows the source account as the sender once anchored to the payout tx", async () => {
      const receiver = makeReceiver(txHash);

      const [section] = await getCompleteSwapHistory([source, receiver]);

      expect(section.data[0].fromAccount.id).toBe(source.id);
      expect(section.data[0].toAccount.id).toBe(receiver.id);
      expect(section.data[0].operation?.hash).toBe(txHash);
    });

    it.each(["pending", "refunded", "expired"])(
      "shows a %s withdraw without a payout tx, dated by its submit",
      async status => {
        const [section] = await getCompleteSwapHistory([source, makeReceiver("", status)]);

        expect(section.data[0]).toMatchObject({ swapId: "swap-id-1", status, date: submittedAt });
        expect(section.data[0].operation).toBeUndefined();
        expect(section.data[0].fromAccount.id).toBe(source.id);
      },
    );

    it("is dated by its submit once anchored, until the payout operation is synced", async () => {
      const receiver = { ...makeReceiver("0xnotsyncedyet"), operations: [] };

      const [section] = await getCompleteSwapHistory([source, receiver]);

      expect(section.data[0].date).toEqual(submittedAt);
      expect(section.data[0].operation).toBeUndefined();
    });

    it("is left out when the source account is gone", async () => {
      expect(await getCompleteSwapHistory([makeReceiver(txHash)])).toEqual([]);
    });
  });
});
