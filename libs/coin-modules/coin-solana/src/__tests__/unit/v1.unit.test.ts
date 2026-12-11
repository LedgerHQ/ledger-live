import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { getChainAPI } from "../../network/chain/index";
import { craftRawTransaction } from "../../logic/craftRawTransaction";

// Pre-built v1 SOL transfer (version byte 0x81), fake blockhash, PAYER signing to self.
// Structurally valid but not broadcastable.
const V1_TX_FIXTURE =
  "gQEAAQAAAADMSQ6SjNLjhzuzQ/yV2jMXnKYPTb9GwsNukSmdVdTmuQEC5IvdNmgZwhyUJ0IuhnzsDudAywLFWcA265wPkApgEc8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAECDAAAAAIAAADoAwAAAAAAAEH610qbrnhmDJP0YUcU3KB6WsCwYc3e01URupdUSSP3NyLxaWfi+6eGOTuxD1svmfseABS6cB7BfKFKeFFaEA8=";

describe("Solana v1 transaction support (SIMD-0385)", () => {
  const mockServer = setupServer();
  const requests: Array<{ method: string; params: unknown[] }> = [];

  beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
  afterEach(() => {
    mockServer.resetHandlers();
    requests.length = 0;
  });
  afterAll(() => mockServer.close());

  it("passes maxSupportedTransactionVersion: 1 to getParsedTransactions", async () => {
    mockServer.use(
      http.post("http://localhost:8899", async ({ request }) => {
        const batch = (await request.json()) as Array<{
          id: string;
          method: string;
          params: unknown[];
        }>;
        requests.push(...batch);
        return HttpResponse.json(batch.map(({ id }) => ({ jsonrpc: "2.0", id, result: null })));
      }),
    );
    const api = getChainAPI({ endpoint: "http://localhost:8899" });

    await api.getParsedTransactions(["5Et9TMD3YMTXAJWnraSe8Tgf5SaV5TbsFNXqZeD83d1"]);

    expect(requests).toEqual([
      expect.objectContaining({
        method: "getTransaction",
        params: [
          "5Et9TMD3YMTXAJWnraSe8Tgf5SaV5TbsFNXqZeD83d1",
          expect.objectContaining({ maxSupportedTransactionVersion: 1 }),
        ],
      }),
    ]);
  });

  it("crafts a v1 transaction without throwing", async () => {
    const result = await craftRawTransaction(V1_TX_FIXTURE);

    expect(result.transaction).toEqual(V1_TX_FIXTURE);
  });
});
