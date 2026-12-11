import { isSolanaError } from "@solana/kit";
import { NetworkError, SolanaTxConfirmationTimeout } from "../../errors";
import { waitForConfirmation } from "./confirmation";

const SIGNATURE =
  "5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW";
const LAST_VALID_BLOCK_HEIGHT = 1000;

type Status = { confirmationStatus: string | null; err: unknown } | null;
type Rpc = Parameters<typeof waitForConfirmation>[0]["rpc"];
type Subscriptions = Parameters<typeof waitForConfirmation>[0]["subscriptions"];

const confirmed: Status = { confirmationStatus: "confirmed", err: null };

const answer = <T>(queue: Array<T | Error>) =>
  jest.fn(() => ({
    send: async () => {
      const next = queue.length > 1 ? queue.shift() : queue[0];
      if (next instanceof Error) throw next;
      return next;
    },
  }));

const buildRpc = ({
  statuses = [null],
  blockHeights = [0],
}: {
  statuses?: Array<Status | Error>;
  blockHeights?: Array<number | Error>;
} = {}) => {
  const getSignatureStatuses = answer(
    statuses.map(status => (status instanceof Error ? status : { value: [status] })),
  );
  const getBlockHeight = answer(blockHeights.map(h => (h instanceof Error ? h : BigInt(h))));
  return {
    rpc: { getSignatureStatuses, getBlockHeight } as unknown as Rpc,
    getSignatureStatuses,
    getBlockHeight,
  };
};

const expired = [LAST_VALID_BLOCK_HEIGHT + 1];

const deferred = <T>() => {
  const settle = {} as { resolve: (value: T) => void };
  const promise = new Promise<T>(resolve => {
    settle.resolve = resolve;
  });
  return { promise, resolve: (value: T) => settle.resolve(value) };
};

const buildSubscriptions = (
  notifications: Array<{ err: unknown }> = [],
  { subscribe }: { subscribe?: () => Promise<AsyncIterable<unknown>> } = {},
) => {
  const iterable = {
    async *[Symbol.asyncIterator]() {
      for (const err of notifications) {
        await new Promise(resolve => setTimeout(resolve, 5));
        yield { context: { slot: 1n }, value: err };
      }
      await new Promise<never>(() => {});
    },
  };
  const subscribeMock = jest.fn(subscribe ?? (async () => iterable));
  const signatureNotifications = jest.fn(() => ({ subscribe: subscribeMock }));
  return {
    subscriptions: { signatureNotifications } as unknown as Subscriptions,
    signatureNotifications,
    subscribe: subscribeMock,
  };
};

const confirm = (rpc: Rpc, subscriptions: Subscriptions, signature = SIGNATURE) =>
  waitForConfirmation({
    rpc,
    subscriptions,
    signature,
    lastValidBlockHeight: LAST_VALID_BLOCK_HEIGHT,
    pollIntervalMs: 0,
  });

describe("waitForConfirmation", () => {
  describe("through the websocket notification", () => {
    it("resolves when the transaction is confirmed", async () => {
      const { rpc } = buildRpc();
      const { subscriptions } = buildSubscriptions([{ err: null }]);

      await expect(confirm(rpc, subscriptions)).resolves.toBeUndefined();
    });

    it("subscribes to the signature at the confirmed commitment, and aborts once done", async () => {
      const { rpc } = buildRpc();
      const { subscriptions, signatureNotifications, subscribe } = buildSubscriptions([
        { err: null },
      ]);

      await confirm(rpc, subscriptions);

      expect(signatureNotifications).toHaveBeenCalledWith(SIGNATURE, { commitment: "confirmed" });
      const [{ abortSignal }] = subscribe.mock.calls[0] as unknown as [
        { abortSignal: AbortSignal },
      ];
      expect(abortSignal.aborted).toBe(true);
    });

    it("rejects with the on-chain error when the transaction failed", async () => {
      const { rpc } = buildRpc();
      const { subscriptions } = buildSubscriptions([{ err: { InstructionError: [0, "Custom"] } }]);

      const error = await confirm(rpc, subscriptions).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(NetworkError);
      expect(error).toMatchObject({
        message: `Transaction ${SIGNATURE} failed: {"InstructionError":[0,"Custom"]}`,
        err: { InstructionError: [0, "Custom"] },
      });
    });
  });

  describe("through the status read once the subscription is set up", () => {
    it.each(["confirmed", "finalized"])("resolves when the transaction is %s", async level => {
      const { rpc } = buildRpc({ statuses: [{ confirmationStatus: level, err: null }] });
      const { subscriptions } = buildSubscriptions();

      await expect(confirm(rpc, subscriptions)).resolves.toBeUndefined();
    });

    it("reads the status without searching the history", async () => {
      const { rpc, getSignatureStatuses } = buildRpc({ statuses: [confirmed] });
      const { subscriptions } = buildSubscriptions();

      await confirm(rpc, subscriptions);

      expect(getSignatureStatuses).toHaveBeenCalledWith([SIGNATURE], {
        searchTransactionHistory: false,
      });
    });

    it("does not read the status before the subscription is set up", async () => {
      const { rpc, getSignatureStatuses } = buildRpc({ statuses: [confirmed] });
      const subscription = deferred<AsyncIterable<unknown>>();
      const { subscriptions } = buildSubscriptions([], { subscribe: () => subscription.promise });

      const confirmation = confirm(rpc, subscriptions);
      await new Promise(resolve => setTimeout(resolve, 20));
      expect(getSignatureStatuses).not.toHaveBeenCalled();

      subscription.resolve({
        [Symbol.asyncIterator]: () => ({ next: async () => ({ done: true, value: undefined }) }),
      });
      await expect(confirmation).resolves.toBeUndefined();
    });

    it.each([
      ["unknown", null],
      ["only processed", { confirmationStatus: "processed", err: null }],
    ])("keeps waiting when the transaction is %s", async (_n, status) => {
      const { rpc } = buildRpc({ statuses: [status] });
      const { subscriptions } = buildSubscriptions([{ err: null }]);

      await expect(confirm(rpc, subscriptions)).resolves.toBeUndefined();
    });

    it("does not take a transaction that is only processed for confirmed", async () => {
      const { rpc } = buildRpc({ statuses: [{ confirmationStatus: "processed", err: null }] });
      const { subscriptions } = buildSubscriptions([{ err: "AccountInUse" }]);

      await expect(confirm(rpc, subscriptions)).rejects.toMatchObject({ err: "AccountInUse" });
    });

    it("does not take a transaction without a confirmation status for confirmed", async () => {
      const { rpc } = buildRpc({ statuses: [{ confirmationStatus: null, err: null }] });
      const { subscriptions } = buildSubscriptions([{ err: "AccountInUse" }]);

      await expect(confirm(rpc, subscriptions)).rejects.toMatchObject({ err: "AccountInUse" });
    });

    it.each(["confirmed", "processed"])(
      "rejects with the on-chain error of a transaction that is %s",
      async level => {
        const { rpc } = buildRpc({
          statuses: [{ confirmationStatus: level, err: "AccountInUse" }],
        });
        const { subscriptions } = buildSubscriptions();

        await expect(confirm(rpc, subscriptions)).rejects.toMatchObject({
          message: `Transaction ${SIGNATURE} failed: "AccountInUse"`,
          err: "AccountInUse",
        });
      },
    );

    it("ignores a status the node fails to answer", async () => {
      const { rpc } = buildRpc({ statuses: [new Error("rpc down")] });
      const { subscriptions } = buildSubscriptions([{ err: null }]);

      await expect(confirm(rpc, subscriptions)).resolves.toBeUndefined();
    });
  });

  describe("when the block height limit is exceeded", () => {
    it("rejects with SolanaTxConfirmationTimeout when the transaction is not found", async () => {
      const { rpc } = buildRpc({ blockHeights: expired });
      const { subscriptions } = buildSubscriptions();

      await expect(confirm(rpc, subscriptions)).rejects.toBeInstanceOf(SolanaTxConfirmationTimeout);
    });

    it("keeps waiting while the block height equals the limit", async () => {
      const { rpc } = buildRpc({ blockHeights: [LAST_VALID_BLOCK_HEIGHT] });
      const { subscriptions } = buildSubscriptions([{ err: null }]);

      await expect(confirm(rpc, subscriptions)).resolves.toBeUndefined();
    });

    it.each(["confirmed", "finalized"])(
      "resolves when the history shows the transaction landed (%s)",
      async level => {
        const { rpc, getSignatureStatuses } = buildRpc({
          statuses: [null, { confirmationStatus: level, err: null }],
          blockHeights: expired,
        });
        const { subscriptions } = buildSubscriptions();

        await expect(confirm(rpc, subscriptions)).resolves.toBeUndefined();
        expect(getSignatureStatuses).toHaveBeenLastCalledWith([SIGNATURE], {
          searchTransactionHistory: true,
        });
      },
    );

    it.each([
      ["failed on-chain", { confirmationStatus: "confirmed", err: "boom" }],
      ["is only processed", { confirmationStatus: "processed", err: null }],
      ["is unknown", null],
    ])("keeps the timeout when the transaction %s", async (_n, history) => {
      const { rpc } = buildRpc({ statuses: [null, history], blockHeights: expired });
      const { subscriptions } = buildSubscriptions();

      await expect(confirm(rpc, subscriptions)).rejects.toBeInstanceOf(SolanaTxConfirmationTimeout);
    });

    it("keeps the timeout when the history cannot be read", async () => {
      const { rpc } = buildRpc({
        statuses: [null, new Error("rpc down")],
        blockHeights: expired,
      });
      const { subscriptions } = buildSubscriptions();

      await expect(confirm(rpc, subscriptions)).rejects.toBeInstanceOf(SolanaTxConfirmationTimeout);
    });
  });

  describe("when the websocket does not work", () => {
    it.each([
      ["the subscription fails", () => Promise.reject(new Error("ws down"))],
      ["the subscription never answers", () => new Promise<never>(() => {})],
    ])("waits for the limit and checks the history when %s", async (_n, subscribe) => {
      const { rpc, getSignatureStatuses } = buildRpc({
        statuses: [confirmed],
        blockHeights: [0, 0, ...expired],
      });
      const { subscriptions } = buildSubscriptions([], { subscribe });

      await expect(confirm(rpc, subscriptions)).resolves.toBeUndefined();
      expect(getSignatureStatuses).toHaveBeenCalledTimes(1);
      expect(getSignatureStatuses).toHaveBeenCalledWith([SIGNATURE], {
        searchTransactionHistory: true,
      });
    });

    it("keeps waiting when the notifications stop with an error", async () => {
      const { rpc } = buildRpc({ blockHeights: [0, ...expired] });
      const { subscriptions } = buildSubscriptions([], {
        subscribe: async () => ({
          [Symbol.asyncIterator]: () => ({ next: () => Promise.reject(new Error("ws down")) }),
        }),
      });

      await expect(confirm(rpc, subscriptions)).rejects.toBeInstanceOf(SolanaTxConfirmationTimeout);
    });
  });

  it("reads a block height the node fails to answer as unknown and keeps polling", async () => {
    const { rpc, getBlockHeight } = buildRpc({
      blockHeights: [new Error("rpc down"), new Error("rpc down"), ...expired],
    });
    const { subscriptions } = buildSubscriptions();

    await expect(confirm(rpc, subscriptions)).rejects.toBeInstanceOf(SolanaTxConfirmationTimeout);
    expect(getBlockHeight).toHaveBeenCalledTimes(3);
  });

  it("stops polling the block height once the transaction is confirmed", async () => {
    const { rpc, getBlockHeight } = buildRpc();
    const { subscriptions } = buildSubscriptions([{ err: null }]);

    await confirm(rpc, subscriptions);
    const callsWhenDone = getBlockHeight.mock.calls.length;
    await new Promise(resolve => setTimeout(resolve, 30));

    expect(getBlockHeight).toHaveBeenCalledTimes(callsWhenDone);
  });

  it("rejects a signature that is not base58 encoded", async () => {
    const { rpc } = buildRpc();
    const { subscriptions } = buildSubscriptions();

    const error = await confirm(rpc, subscriptions, "sig").catch((e: unknown) => e);

    expect(isSolanaError(error)).toBe(true);
  });
});
