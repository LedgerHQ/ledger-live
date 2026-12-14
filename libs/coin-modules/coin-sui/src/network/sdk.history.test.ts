import type { SuiGrpcClient } from "@mysten/sui/grpc";
import { DEFAULT_MAX_SYNC_TRANSACTIONS, DEFAULT_MAX_TX_QUERY } from "../tuning";
import type { SuiGraphQLClient } from "./graphql/client";
import { getTransactionsByAddressGraphQL } from "./sdk.graphql";
import { listHistoryByAddressGrpc } from "./sdk.grpc";

jest.mock("./grpc/transactions", () => ({
  ...jest.requireActual("./grpc/transactions"),
  grpcTxToSuiTransaction: jest.fn((tx: { digest: string }) => tx),
}));

jest.mock("./graphql/transactions", () => ({
  ...jest.requireActual("./graphql/transactions"),
  graphqlTxToSuiTransaction: jest.fn((node: { digest: string }) => node),
  isFinalizedTxNode: jest.fn(() => true),
}));

const ADDRESS = `0x${"0".repeat(63)}a`;
// QueryEndReason: ITEM_LIMIT = 1 (more to read), LEDGER_TIP = 5 (nothing left).
const ITEM_LIMIT = 1;
const LEDGER_TIP = 5;

const grpcPage = (digests: string[], cursor: number, reason: number) => [
  ...digests.map(digest => ({ transaction: { digest } })),
  { watermark: { cursor: new Uint8Array([cursor]) }, end: { reason } },
];

const grpcApi = (pages: unknown[][]) => {
  const listTransactions = jest.fn();
  pages.forEach(frames =>
    listTransactions.mockReturnValueOnce({
      responses: (async function* () {
        yield* frames;
      })(),
    }),
  );
  return {
    api: { ledgerService: { listTransactions } } as unknown as SuiGrpcClient,
    listTransactions,
  };
};

const digests = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${prefix}-${i}`);

describe("history walk at the default limits", () => {
  it("reaches a new transaction behind a saved checkpoint that replays a full page", async () => {
    const replayed = digests("stored", DEFAULT_MAX_TX_QUERY);
    const { api, listTransactions } = grpcApi([
      grpcPage(replayed, 1, ITEM_LIMIT),
      grpcPage(["brand-new"], 2, LEDGER_TIP),
    ]);

    const history = await listHistoryByAddressGrpc(api, {
      address: ADDRESS,
      limit: DEFAULT_MAX_SYNC_TRANSACTIONS,
      pageSize: DEFAULT_MAX_TX_QUERY,
      order: "asc",
      startCheckpoint: 42,
    });

    expect(history.map(tx => tx.digest)).toEqual([...replayed, "brand-new"]);
    const [first, second] = listTransactions.mock.calls.map(([request]) => request);
    // Ascending from the saved checkpoint, inclusive; the next page resumes after the first
    // page's watermark.
    expect(first.startCheckpoint).toBe(42n);
    expect(first.options).toMatchObject({ limit: DEFAULT_MAX_TX_QUERY, ordering: 0 });
    expect(second.options.after).toEqual(new Uint8Array([1]));
  });

  it("stops at the page guard with a shorter history on gRPC", async () => {
    // A page of one transaction and 300 wanted: the walk needs 300 pages, the guard allows 100.
    const listTransactions = jest.fn().mockImplementation(() => {
      const n = listTransactions.mock.calls.length;
      return {
        responses: (async function* () {
          yield* grpcPage([`tx-${n}`], n, ITEM_LIMIT);
        })(),
      };
    });
    const api = { ledgerService: { listTransactions } } as unknown as SuiGrpcClient;

    const history = await listHistoryByAddressGrpc(api, {
      address: ADDRESS,
      limit: DEFAULT_MAX_SYNC_TRANSACTIONS,
      pageSize: 1,
      order: "desc",
    });

    expect(listTransactions).toHaveBeenCalledTimes(100);
    expect(history).toHaveLength(100);
  });

  it("throws at the page guard on GraphQL", async () => {
    let page = 0;
    const query = jest.fn().mockImplementation(async () => {
      page++;
      return {
        data: {
          transactions: {
            nodes: [{ digest: `tx-${page}` }],
            pageInfo: {
              hasNextPage: true,
              hasPreviousPage: true,
              startCursor: `c${page}`,
              endCursor: `c${page}`,
            },
          },
        },
      };
    });
    const api = { query } as unknown as SuiGraphQLClient;

    await expect(
      getTransactionsByAddressGraphQL(api, ADDRESS, DEFAULT_MAX_SYNC_TRANSACTIONS, 1),
    ).rejects.toThrow("exceeded 100 pages");
    expect(query).toHaveBeenCalledTimes(100);
  });
});
