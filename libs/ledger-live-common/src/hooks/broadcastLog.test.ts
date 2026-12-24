import { toBroadcastFailureLog, toBroadcastLogEvent } from "./broadcastLog";
import type { ErrorLogEvent } from "./useBroadcast";

const common = {
  appVersion: "1.0.0",
  currencyId: "ethereum",
  family: "evm",
  isTestnet: false,
  isSendMax: false,
  source: { type: "coin-module" as const, name: "ledger-live-desktop" },
};

describe("toBroadcastLogEvent", () => {
  it("drops attributes outside the allowlist", () => {
    const event = {
      status: "success" as const,
      ...common,
      unexpected: { signature: "0xsigned" },
    };

    const logged = toBroadcastLogEvent(event);

    expect(logged).toEqual({ status: "success", ...common });
    expect(logged).not.toHaveProperty("unexpected");
  });
});

describe("toBroadcastFailureLog", () => {
  const signedTx = "0x02f8b20181a0843b9aca00850df8475800830186a094";
  const txPayload = { signature: signedTx, rawData: { raw_hex: "raw-hex" } };

  function failure(error: Error): ErrorLogEvent {
    return { status: "failure", error, txPayload, ...common };
  }

  it("keeps the error, its message and its stack as they are", () => {
    const error = new Error(`rejected tx ${signedTx}`);

    const log = toBroadcastFailureLog(failure(error));

    expect(log.error).toBe(error);
    expect(log.error.message).toBe(`rejected tx ${signedTx}`);
  });

  it("groups the error on the shape of its message", () => {
    const error = new Error("insufficient funds: have 1000 want 2500 for 0xabc123");

    expect(toBroadcastFailureLog(failure(error)).errorGroup).toBe(
      "insufficient funds: have [n] want [n] for [id]",
    );
  });

  it("gives the same group to the same failure with different values", () => {
    const first = toBroadcastFailureLog(failure(new Error("have 1000 want 2500")));
    const second = toBroadcastFailureLog(failure(new Error("have 7 want 9")));

    expect(first.errorGroup).toBe(second.errorGroup);
  });

  it("keeps flat error properties and drops nested ones", () => {
    const error = Object.assign(new Error("failed"), {
      code: "ERR_REJECTED",
      transactionId: 0,
      retryable: false,
      payload: signedTx,
      transaction: { from: "0xabc", data: signedTx },
    });

    expect(toBroadcastFailureLog(failure(error)).errorContext).toEqual({
      code: "ERR_REJECTED",
      transactionId: 0,
      retryable: false,
      payload: signedTx,
    });
  });

  it("redacts account ids and extended keys from the error properties", () => {
    const extendedKey = `xpub6C${"TestKey".repeat(15)}`;
    const error = Object.assign(new Error("failed"), {
      accountId: `js:2:bitcoin:${extendedKey}:native_segwit`,
      key: extendedKey,
    });

    expect(toBroadcastFailureLog(failure(error)).errorContext).toEqual({
      accountId: "js:2:bitcoin:[redacted]:native_segwit",
      key: "[redacted]",
    });
  });

  it("keeps the tx payload and the allowlisted event attributes", () => {
    const event = { ...failure(new Error("failed")), unexpected: "value" };

    expect(toBroadcastFailureLog(event).event).toEqual({ status: "failure", txPayload, ...common });
  });
});
