import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { TonJettonTransfer, TonTransaction } from "../../bridge/bridgeHelpers/api.types";
import { jettonOutcomeReader } from "../../bridge/bridgeHelpers/jettonOutcomes";
import { TON_API_MOCKED, mockTonConfig } from "../../test/context";
import {
  NOT_MASTER_RAW,
  OWNER,
  OWNER_JETTON_WALLET_RAW,
  OWNER_RAW,
  PEER,
  PEER_RAW,
  bouncedDeliveryTrace,
  excessRefundTx,
  jettonOut,
  jettonSendTx,
  rejectedSendTrace,
  undeliveredTrace,
} from "../../test/history.fixtures";

const newReader = () => jettonOutcomeReader(() => {})(mockTonConfig);

const asTx = (tx: unknown) => tx as TonTransaction;
const asRow = (row: unknown) => row as TonJettonTransfer;

const OWNER_NOT_WALLET = {
  address: OWNER_JETTON_WALLET_RAW,
  balance: "35000000000",
  owner: OWNER_RAW,
  jetton: NOT_MASTER_RAW,
};

describe("jettonOutcomeReader", () => {
  const server = setupServer();
  let requests: Record<string, number>;

  const serve = ({
    traces = [] as unknown[],
    walletsOf = {} as Record<string, unknown[]>,
    tracesStatus = 200,
  }) =>
    server.use(
      http.get(`${TON_API_MOCKED}/traces`, () => {
        requests.traces = (requests.traces ?? 0) + 1;
        return HttpResponse.json({ traces }, { status: tracesStatus });
      }),
      http.get(`${TON_API_MOCKED}/jetton/wallets`, ({ request }) => {
        requests.wallets = (requests.wallets ?? 0) + 1;
        const owner = new URL(request.url).searchParams.get("owner_address") ?? "";
        return HttpResponse.json({ jetton_wallets: walletsOf[owner] ?? [] });
      }),
    );

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });
  beforeEach(() => {
    requests = {};
  });
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it("reads a listed transfer's rejected delivery from its trace", async () => {
    serve({ traces: [bouncedDeliveryTrace("restored")] });

    const { deliveryFailed } = await newReader()(OWNER, [], [asRow(jettonOut)]);

    expect(deliveryFailed(jettonOut.transaction_hash)).toBe(true);
  });

  it("names a send its own jetton wallet rejected by the master of the owner's jetton wallet", async () => {
    serve({ traces: [rejectedSendTrace], walletsOf: { [OWNER]: [OWNER_NOT_WALLET] } });

    const { rejectedSends } = await newReader()(OWNER, [asTx(jettonSendTx)], []);

    expect(rejectedSends).toEqual([
      {
        tx: jettonSendTx,
        master: NOT_MASTER_RAW,
        transfer: expect.objectContaining({ amount: 5000000000n, destination: PEER_RAW }),
      },
    ]);
  });

  it("drops a rejected send while the owner's jetton wallets lack its wallet, and names it once listed", async () => {
    serve({ traces: [rejectedSendTrace] });
    const read = newReader();

    const unlisted = await read(OWNER, [asTx(jettonSendTx)], []);
    serve({ traces: [rejectedSendTrace], walletsOf: { [OWNER]: [OWNER_NOT_WALLET] } });
    const listed = await read(OWNER, [asTx(jettonSendTx)], []);

    expect(unlisted.rejectedSends).toEqual([]);
    expect(listed.rejectedSends).toHaveLength(1);
    expect(requests).toEqual({ traces: 1, wallets: 2 });
  });

  it("finds the owner's jetton wallet past the first page of its listing", async () => {
    const foreignWallets = Array.from({ length: 1000 }, (_, i) => ({
      ...OWNER_NOT_WALLET,
      address: `0:${i.toString(16).padStart(64, "0")}`,
    }));
    server.use(
      http.get(`${TON_API_MOCKED}/traces`, () =>
        HttpResponse.json({ traces: [rejectedSendTrace] }),
      ),
      http.get(`${TON_API_MOCKED}/jetton/wallets`, ({ request }) => {
        const offset = Number(new URL(request.url).searchParams.get("offset"));
        return HttpResponse.json({
          jetton_wallets: offset === 0 ? foreignWallets : [OWNER_NOT_WALLET],
        });
      }),
    );

    const { rejectedSends } = await newReader()(OWNER, [asTx(jettonSendTx)], []);

    expect(rejectedSends).toHaveLength(1);
  });

  it("does not lend one owner's jetton wallet to another owner's rejected order", async () => {
    serve({ traces: [rejectedSendTrace], walletsOf: { [OWNER]: [OWNER_NOT_WALLET] } });
    const read = newReader();

    const owners = await read(OWNER, [asTx(jettonSendTx)], []);
    const peers = await read(PEER, [asTx(jettonSendTx)], []);

    expect(owners.rejectedSends).toHaveLength(1);
    expect(peers.rejectedSends).toEqual([]);
  });

  it("reads a send's rejection once its transaction names its trace", async () => {
    serve({ traces: [rejectedSendTrace], walletsOf: { [OWNER]: [OWNER_NOT_WALLET] } });
    const read = newReader();

    const unindexed = await read(OWNER, [asTx({ ...jettonSendTx, trace_id: null })], []);
    expect(unindexed.rejectedSends).toEqual([]);
    expect(requests).toEqual({});

    const indexed = await read(OWNER, [asTx(jettonSendTx)], []);
    expect(indexed.rejectedSends).toHaveLength(1);
  });

  it("reads a settled delivery once", async () => {
    serve({ traces: [bouncedDeliveryTrace("restored")] });
    const read = newReader();

    await read(OWNER, [], [asRow(jettonOut)]);
    const second = await read(OWNER, [], [asRow(jettonOut)]);

    expect(requests).toEqual({ traces: 1 });
    expect(second.deliveryFailed(jettonOut.transaction_hash)).toBe(true);
  });

  it("reads a delivery settled on one indexer again on another", async () => {
    const OTHER = "https://other.mocked/api/v3";
    serve({ traces: [bouncedDeliveryTrace("restored")] });
    server.use(
      http.get(`${OTHER}/traces`, () => {
        requests.other = (requests.other ?? 0) + 1;
        return HttpResponse.json({ traces: [] });
      }),
    );
    const readerFor = jettonOutcomeReader(() => {});

    await readerFor(mockTonConfig)(OWNER, [], [asRow(jettonOut)]);
    const other = await readerFor({ ...mockTonConfig, node: { url: OTHER } })(
      OWNER,
      [],
      [asRow(jettonOut)],
    );

    expect(requests).toEqual({ traces: 1, other: 1 });
    expect(other.deliveryFailed(jettonOut.transaction_hash)).toBe(false);
  });

  it("logs an unavailable trace through the context logger", async () => {
    serve({ tracesStatus: 404 });
    const logger = jest.fn();

    await jettonOutcomeReader(logger)(mockTonConfig)(OWNER, [], [asRow(jettonOut)]);

    expect(logger).toHaveBeenCalledWith(
      "ton",
      expect.stringContaining("jetton transfer traces unavailable"),
    );
  });

  it("reads a rejected send's trace and the owner's jetton wallets once", async () => {
    serve({ traces: [rejectedSendTrace], walletsOf: { [OWNER]: [OWNER_NOT_WALLET] } });
    const read = newReader();

    await read(OWNER, [asTx(jettonSendTx)], []);
    const second = await read(OWNER, [asTx(jettonSendTx)], []);

    expect(requests).toEqual({ traces: 1, wallets: 1 });
    expect(second.rejectedSends).toHaveLength(1);
  });

  it("leaves transfers successful while their traces are unavailable, and reads them on the next sync", async () => {
    const read = newReader();
    serve({ tracesStatus: 404 });

    const unavailable = await read(OWNER, [], [asRow(jettonOut)]);
    expect(unavailable.deliveryFailed(jettonOut.transaction_hash)).toBe(false);

    serve({ traces: [bouncedDeliveryTrace("restored")] });
    const available = await read(OWNER, [], [asRow(jettonOut)]);
    expect(available.deliveryFailed(jettonOut.transaction_hash)).toBe(true);
  });

  it("reads a delivery the trace had yet to run again on the next sync", async () => {
    const read = newReader();
    serve({ traces: [undeliveredTrace(true)] });

    const running = await read(OWNER, [], [asRow(jettonOut)]);
    expect(running.deliveryFailed(jettonOut.transaction_hash)).toBe(false);

    serve({ traces: [bouncedDeliveryTrace("restored")] });
    const complete = await read(OWNER, [], [asRow(jettonOut)]);
    expect(complete.deliveryFailed(jettonOut.transaction_hash)).toBe(true);
    expect(requests.traces).toBe(2);
  });

  it("asks for no trace when the history holds no jetton transfer", async () => {
    serve({});

    await newReader()(OWNER, [asTx(excessRefundTx)], []);

    expect(requests).toEqual({});
  });
});
