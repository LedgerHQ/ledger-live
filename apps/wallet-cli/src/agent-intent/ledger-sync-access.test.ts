import { describe, expect, it } from "bun:test";
import { checkLedgerSyncAccess } from "./ledger-sync-access";
import { hasAbandonedRequests } from "../shared/abandoned-requests";

const ACCOUNT_ACCESS = {
  mode: "direct-app16-key-reader" as const,
  environment: "production" as const,
  trustchainId: "app16-root",
  applicationPath: "m/0'/16'/0'",
};
const CREDENTIALS = { pubkey: "02ab", privatekey: "secret" };

function sdkRestoring(restore: () => Promise<unknown>) {
  return (() => ({ restoreTrustchain: restore })) as never;
}

function ejected(): Error {
  const err = new Error("ejected");
  err.name = "TrustchainEjected";
  return err;
}

describe("checkLedgerSyncAccess", () => {
  it("reports present when the agent key restores its Ledger Sync access", async () => {
    const result = await checkLedgerSyncAccess(ACCOUNT_ACCESS, CREDENTIALS, {
      createSdk: sdkRestoring(async () => ({ rootId: "app16-root" })),
    });
    expect(result).toBe("present");
  });

  it("reports removed when Ledger Sync ejected the agent", async () => {
    const result = await checkLedgerSyncAccess(ACCOUNT_ACCESS, CREDENTIALS, {
      createSdk: sdkRestoring(async () => {
        throw ejected();
      }),
    });
    expect(result).toBe("removed");
  });

  it("reports unchecked on any other failure, also when the SDK can't be created", async () => {
    expect(
      await checkLedgerSyncAccess(ACCOUNT_ACCESS, CREDENTIALS, {
        createSdk: sdkRestoring(async () => {
          throw new Error("connect ECONNREFUSED");
        }),
      }),
    ).toBe("unchecked");
    expect(
      await checkLedgerSyncAccess(ACCOUNT_ACCESS, CREDENTIALS, {
        createSdk: (() => {
          throw new Error("no environment");
        }) as never,
      }),
    ).toBe("unchecked");
  });

  it("reports unchecked on a Ctrl-C meanwhile, so what was already saved is still reported", async () => {
    // Other modules' SIGINT handlers would act on the emitted signal.
    const otherListeners = process.listeners("SIGINT");
    process.removeAllListeners("SIGINT");
    try {
      const result = checkLedgerSyncAccess(ACCOUNT_ACCESS, CREDENTIALS, {
        createSdk: sdkRestoring(() => new Promise(() => {})),
      });
      process.emit("SIGINT");

      expect(await result).toBe("unchecked");
      expect(hasAbandonedRequests()).toBe(true);
      expect(process.listenerCount("SIGINT")).toBe(0);
    } finally {
      for (const listener of otherListeners) process.on("SIGINT", listener);
    }
  });

  it("removes its signal listeners once answered", async () => {
    const listeners = [process.listenerCount("SIGINT"), process.listenerCount("SIGTERM")];
    await checkLedgerSyncAccess(ACCOUNT_ACCESS, CREDENTIALS, {
      createSdk: sdkRestoring(async () => ({ rootId: "app16-root" })),
    });
    expect([process.listenerCount("SIGINT"), process.listenerCount("SIGTERM")]).toEqual(listeners);
  });

  it("reports unchecked when Ledger Sync doesn't answer in time, and lets the process exit", async () => {
    const result = await checkLedgerSyncAccess(ACCOUNT_ACCESS, CREDENTIALS, {
      timeoutMs: 10,
      createSdk: sdkRestoring(() => new Promise(() => {})),
    });
    expect(result).toBe("unchecked");
    expect(hasAbandonedRequests()).toBe(true);
  });
});
