import BigNumber from "bignumber.js";
import type { Account, SwapOperation, TokenAccount } from "@ledgerhq/types-live";
import { TransactionStatus } from "@ledgerhq/wallet-api-exchange-module";
import { genAccount } from "../../mock/account";
import { getMultipleStatus } from "./getStatus";
import updateAccountSwapStatus, {
  hasSwapsAwaitingPayoutHash,
  isSwapAwaitingPayoutHash,
} from "./updateAccountSwapStatus";

jest.mock("./getStatus", () => ({ getMultipleStatus: jest.fn() }));
const mockedGetMultipleStatus = jest.mocked(getMultipleStatus);

const SWAP_ID = "withdraw-swap-id";
const TX_HASH = "0xpayouthash";

// A perps withdraw entry, kept on the receiving account until its payout tx is known.
const withdrawEntry = (overrides: Partial<SwapOperation> = {}): SwapOperation => ({
  provider: "swapkit_hyperliquid",
  swapId: SWAP_ID,
  status: TransactionStatus.Pending,
  receiverAccountId: "receiver",
  fromAccountId: "hypercore",
  operationId: "",
  fromAmount: new BigNumber(5_000_000),
  toAmount: new BigNumber(1),
  ...overrides,
});

const accountWith = (entry: SwapOperation): Account => ({
  ...genAccount("receiver", { operationsSize: 0 }),
  swapHistory: [entry],
});

describe("updateAccountSwapStatus", () => {
  beforeEach(() => mockedGetMultipleStatus.mockReset());

  it("anchors an entry to the payout tx hash returned with its status", async () => {
    mockedGetMultipleStatus.mockResolvedValue([
      { provider: "swapkit_hyperliquid", swapId: SWAP_ID, status: "finished", txHash: TX_HASH },
    ]);

    const updated = await updateAccountSwapStatus(accountWith(withdrawEntry()));

    expect(updated?.swapHistory[0]).toMatchObject({ status: "finished", operationId: TX_HASH });
  });

  it("keeps polling a finished entry until its payout tx hash is known", async () => {
    mockedGetMultipleStatus.mockResolvedValue([
      { provider: "swapkit_hyperliquid", swapId: SWAP_ID, status: "finished" },
    ]);
    const entry = withdrawEntry({ status: TransactionStatus.Finished });

    const updated = await updateAccountSwapStatus(accountWith(entry));

    expect(mockedGetMultipleStatus).toHaveBeenCalledWith([
      expect.objectContaining({ swapId: SWAP_ID }),
    ]);
    expect(updated).toBeUndefined();
  });

  it("stops polling a refunded entry, which never gets a payout tx", async () => {
    const entry = withdrawEntry({ status: TransactionStatus.Refunded });

    await updateAccountSwapStatus(accountWith(entry));

    expect(mockedGetMultipleStatus).not.toHaveBeenCalled();
  });

  it("keeps the operation id of an anchored entry", async () => {
    mockedGetMultipleStatus.mockResolvedValue([
      { provider: "swapkit_hyperliquid", swapId: SWAP_ID, status: "finished", txHash: "0xother" },
    ]);

    const updated = await updateAccountSwapStatus(
      accountWith(withdrawEntry({ operationId: TX_HASH })),
    );

    expect(updated?.swapHistory[0].operationId).toBe(TX_HASH);
  });

  it("finishes a 1inch Fusion swap saved under the oneinch provider", async () => {
    const orderHash = "0xorderhash";
    mockedGetMultipleStatus
      .mockResolvedValueOnce([{ provider: "oneinch", swapId: orderHash, status: "unknown" }])
      .mockResolvedValueOnce([
        { provider: "oneinchfusion", swapId: orderHash, status: "finished" },
      ]);
    const entry = withdrawEntry({
      provider: "oneinch",
      swapId: orderHash,
      operationId: "receiver-0xfill-OUT",
    });

    const account = accountWith(entry);

    const updated = await updateAccountSwapStatus(account);

    expect(mockedGetMultipleStatus).toHaveBeenLastCalledWith([
      { provider: "oneinchfusion", swapId: orderHash, network: account.currency.id },
    ]);
    expect(updated?.swapHistory[0]).toMatchObject({ provider: "oneinch", status: "finished" });
  });

  it("asks for a oneinchfusion swap status on the account's network", async () => {
    const orderHash = "0xorderhash";
    mockedGetMultipleStatus.mockResolvedValue([
      { provider: "oneinchfusion", swapId: orderHash, status: "finished" },
    ]);
    const entry = withdrawEntry({
      provider: "oneinchfusion",
      swapId: orderHash,
      operationId: "receiver-0xfill-OUT",
    });
    const account = accountWith(entry);

    const updated = await updateAccountSwapStatus(account);

    expect(mockedGetMultipleStatus).toHaveBeenCalledWith([
      { provider: "oneinchfusion", swapId: orderHash, network: account.currency.id },
    ]);
    expect(updated?.swapHistory[0].status).toBe("finished");
  });

  describe("with a provider requiring an operation id", () => {
    const SENDER_ID = "js:2:bitcoin:xpub-placeholder:native_segwit";
    const PAYIN_HASH = "43a618b3";

    const savedEntry = (operationId: string): SwapOperation =>
      withdrawEntry({ provider: "nearintents", fromAccountId: undefined, operationId });

    beforeEach(() => {
      mockedGetMultipleStatus.mockResolvedValue([
        { provider: "nearintents", swapId: SWAP_ID, status: "pending" },
      ]);
    });

    it.each([
      ["a transaction hash", PAYIN_HASH],
      ["a transaction hash with a hyphen", "ab_cd-ef"],
    ])("sends %s as operation id, never the account id", async (_, hash) => {
      const operationId = `${SENDER_ID}-${hash}-OUT`;
      const [operation] = genAccount("sender", { operationsSize: 1 }).operations;
      const account: Account = {
        ...accountWith(savedEntry(operationId)),
        operations: [{ ...operation, id: operationId, hash }],
      };

      await updateAccountSwapStatus(account);

      expect(mockedGetMultipleStatus).toHaveBeenCalledWith([
        { provider: "nearintents", swapId: SWAP_ID, transactionId: hash, operationId: hash },
      ]);
    });

    it("sends the transaction hash of a saved swap whose operation is not synced", async () => {
      await updateAccountSwapStatus(accountWith(savedEntry(`${SENDER_ID}-${PAYIN_HASH}-OUT`)));

      expect(mockedGetMultipleStatus).toHaveBeenCalledWith([
        { provider: "nearintents", swapId: SWAP_ID, operationId: PAYIN_HASH },
      ]);
    });

    describe("when the hash contains hyphens and the operation is not synced", () => {
      const HASH = "ab_cd-ef";
      const HEDERA_ID = "js:2:hedera:0.0.1:hederaBip44";
      const hederaAccount: Account = {
        ...genAccount("sender", { operationsSize: 0 }),
        id: HEDERA_ID,
      };

      it.each(["OUT", "OUT-i0"])("sends the full hash of a main account swap (%s)", async type => {
        await updateAccountSwapStatus({
          ...hederaAccount,
          swapHistory: [savedEntry(`${HEDERA_ID}-${HASH}-${type}`)],
        });

        expect(mockedGetMultipleStatus).toHaveBeenCalledWith([
          { provider: "nearintents", swapId: SWAP_ID, operationId: HASH },
        ]);
      });

      it.each(["OUT", "OUT-i0"])("sends the full hash of a token account swap (%s)", async type => {
        const tokenAccountId = `${HEDERA_ID}+hedera%2Fhts%2Fusdc_0.0.2`;
        const tokenAccount = {
          type: "TokenAccount",
          id: tokenAccountId,
          parentId: HEDERA_ID,
          operations: [],
          swapHistory: [savedEntry(`${tokenAccountId}-${HASH}-${type}`)],
        } as unknown as TokenAccount;

        await updateAccountSwapStatus({ ...hederaAccount, subAccounts: [tokenAccount] });

        expect(mockedGetMultipleStatus).toHaveBeenCalledWith([
          { provider: "nearintents", swapId: SWAP_ID, operationId: HASH },
        ]);
      });
    });

    it("sends no hash of another operation when the saved operation id is empty", async () => {
      const { operations } = genAccount("sender", { operationsSize: 1 });

      await updateAccountSwapStatus({ ...accountWith(savedEntry("")), operations });

      expect(mockedGetMultipleStatus).toHaveBeenCalledWith([
        { provider: "nearintents", swapId: SWAP_ID },
      ]);
    });

    it("sends no operation id when the saved one has no transaction hash", async () => {
      await updateAccountSwapStatus(accountWith(savedEntry(`${SENDER_ID}--OUT`)));

      const [[request]] = mockedGetMultipleStatus.mock.calls[0];
      expect(request).not.toHaveProperty("operationId");
    });
  });

  describe("isSwapAwaitingPayoutHash", () => {
    it("is true for a pending or finished entry not anchored to an operation yet", () => {
      expect(isSwapAwaitingPayoutHash(withdrawEntry())).toBe(true);
      expect(isSwapAwaitingPayoutHash(withdrawEntry({ status: TransactionStatus.Finished }))).toBe(
        true,
      );
    });

    it("is false once anchored, or for a refunded or expired entry that never gets a payout", () => {
      expect(isSwapAwaitingPayoutHash(withdrawEntry({ status: TransactionStatus.Expired }))).toBe(
        false,
      );
      expect(isSwapAwaitingPayoutHash(withdrawEntry({ operationId: TX_HASH }))).toBe(false);
      expect(isSwapAwaitingPayoutHash(withdrawEntry({ status: TransactionStatus.Refunded }))).toBe(
        false,
      );
    });
  });

  it("finds the accounts holding a swap waiting for its payout tx hash", () => {
    expect(hasSwapsAwaitingPayoutHash([accountWith(withdrawEntry())])).toBe(true);
    expect(hasSwapsAwaitingPayoutHash([accountWith(withdrawEntry({ operationId: TX_HASH }))])).toBe(
      false,
    );
  });
});
