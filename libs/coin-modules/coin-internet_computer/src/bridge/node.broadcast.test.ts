import type { IcpCurrencyConfig } from "../config";
import { IcpInvalidConfigError } from "../errors";
import { createMockContext, icpConfig } from "../fixtures/config";
import { createBridges } from "./index";
import { DEFAULT_BROADCAST_RETRIES, DEFAULT_BROADCAST_RETRY_DELAY_MS } from "../tuning";

jest.mock("../network/api");
jest.mock("../logic/crypto");

import * as api from "../network/api";
import { derivePrincipalFromPubkey } from "../logic/crypto";

const configFor = (url: string): IcpCurrencyConfig => ({ ...icpConfig, gateway: { url } });

const signed = (rawData: Record<string, string>) =>
  ({
    account: { xpub: "04abcd" },
    signedOperation: { operation: { extra: {} }, signature: "", rawData },
  }) as unknown as Parameters<ReturnType<typeof createBridges>["accountBridge"]["broadcast"]>[0];

const POLL = { retries: DEFAULT_BROADCAST_RETRIES, retryDelayMs: DEFAULT_BROADCAST_RETRY_DELAY_MS };

const stakeTransfer = signed({
  encodedSignedCallBlob: "aa",
  transferRequestIdHex: "bb",
  methodName: "create_neuron",
  stakeNonce: "42",
});

const neuronCommand = signed({
  encodedSignedCallBlob: "aa",
  encodedSignedReadStateBlob: "cc",
  requestId: "dd",
  methodName: "manage_neuron",
});

/** The host each network call of the module was handed. */
const hostsCalled = (): string[] =>
  [
    api.broadcastTxn,
    api.readTransferOutcome,
    api.claimOrRefreshNeuronFromAccount,
    api.readReplyFromCanister,
  ].flatMap(fn => jest.mocked(fn).mock.calls.map(([host]) => host));

describe("account bridge broadcast node", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(derivePrincipalFromPubkey).mockReturnValue({} as never);
    jest.mocked(api.broadcastTxn).mockResolvedValue(new Uint8Array());
    jest.mocked(api.readTransferOutcome).mockResolvedValue({ Ok: 1n });
    jest.mocked(api.claimOrRefreshNeuronFromAccount).mockResolvedValue(7n);
    jest.mocked(api.readReplyFromCanister).mockResolvedValue(new Uint8Array());
  });

  it("submits and claims a stake transfer on the configured node", async () => {
    const { accountBridge } = createBridges(
      jest.fn(),
      createMockContext(() => configFor("http://127.0.0.1:4943")),
    );

    await accountBridge.broadcast(stakeTransfer);

    expect(api.claimOrRefreshNeuronFromAccount).toHaveBeenCalled();
    expect(new Set(hostsCalled())).toEqual(new Set(["http://127.0.0.1:4943"]));
  });

  it("sends a neuron command, read_state poll included, to the configured node", async () => {
    const { accountBridge } = createBridges(
      jest.fn(),
      createMockContext(() => configFor("http://127.0.0.1:4943")),
    );

    await accountBridge.broadcast(neuronCommand);

    expect(api.readReplyFromCanister).toHaveBeenCalledWith(
      "http://127.0.0.1:4943",
      Buffer.from("aa", "hex"),
      Buffer.from("cc", "hex"),
      expect.any(String),
      "dd",
      POLL,
    );
  });

  // Read once per broadcast, not once per bridge: a changed config reaches the next broadcast, and
  // one broadcast never splits across two nodes.
  it("reads the config once per broadcast", async () => {
    const urls = ["http://127.0.0.1:1111", "http://127.0.0.1:2222"];
    let reads = 0;
    const { accountBridge } = createBridges(
      jest.fn(),
      createMockContext(() => configFor(urls[reads++])),
    );

    await accountBridge.broadcast(stakeTransfer);
    expect(reads).toBe(1);
    expect(new Set(hostsCalled())).toEqual(new Set([urls[0]]));

    jest.clearAllMocks();
    await accountBridge.broadcast(stakeTransfer);
    expect(reads).toBe(2);
    expect(new Set(hostsCalled())).toEqual(new Set([urls[1]]));
  });

  it.each([
    ["a stake transfer", stakeTransfer],
    ["a neuron command", neuronCommand],
  ])("fails %s before any call when the config cannot be read", async (_, transaction) => {
    const noConfig = new Error("no coin config");
    const { accountBridge } = createBridges(
      jest.fn(),
      createMockContext(() => {
        throw noConfig;
      }),
    );

    await expect(accountBridge.broadcast(transaction)).rejects.toBe(noConfig);
    expect(hostsCalled()).toEqual([]);
  });

  it.each([
    ["a stake transfer", stakeTransfer, api.claimOrRefreshNeuronFromAccount, 3],
    ["a neuron command", neuronCommand, api.readReplyFromCanister, 5],
  ] as const)("polls for %s as the config says", async (_, transaction, networkCall, pollIndex) => {
    const { accountBridge } = createBridges(
      jest.fn(),
      createMockContext({
        ...configFor("http://127.0.0.1:4943"),
        broadcast: { retries: 3, retryDelayMs: 25 },
      }),
    );

    await accountBridge.broadcast(transaction);

    expect(jest.mocked(networkCall).mock.calls[0][pollIndex]).toEqual({
      retries: 3,
      retryDelayMs: 25,
    });
  });

  it("fails before any call when the polling in the config is invalid", async () => {
    const { accountBridge } = createBridges(
      jest.fn(),
      createMockContext({
        ...configFor("http://127.0.0.1:4943"),
        broadcast: { retries: 0 },
      }),
    );

    await expect(accountBridge.broadcast(stakeTransfer)).rejects.toThrow(IcpInvalidConfigError);
    expect(hostsCalled()).toEqual([]);
  });
});
