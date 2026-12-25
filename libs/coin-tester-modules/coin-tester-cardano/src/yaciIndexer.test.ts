import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { extractPaymentKeyFromAddress } from "@ledgerhq/coin-cardano/utils";
import { YACI_STORE_API } from "./yaci";
import {
  latestParams,
  listTransactions,
  registerAddress,
  resetRegisteredAddresses,
} from "./yaciIndexer";

// yaci.ts tears the devnet down on process exit; keep that from touching a real container.
jest.mock("docker-compose", () => ({ down: jest.fn().mockResolvedValue({}) }));

const PARAMS = { key_deposit: 2_000_000 };
const PARAMS_URL = `${YACI_STORE_API}/epochs/latest/parameters`;

const server = setupServer();
const paramsEndpoint = jest.fn<Response | Promise<Response>, []>();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

beforeEach(() => {
  paramsEndpoint.mockReset();
  server.use(http.get(PARAMS_URL, () => paramsEndpoint()));
  jest.useFakeTimers();
});

afterEach(() => {
  server.resetHandlers();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("latestParams", () => {
  it("retries until the store serves the epoch parameters", async () => {
    paramsEndpoint
      .mockReturnValueOnce(HttpResponse.error())
      .mockReturnValueOnce(new HttpResponse(null, { status: 500 }))
      .mockReturnValueOnce(HttpResponse.json(PARAMS));

    const params = latestParams();
    await jest.advanceTimersByTimeAsync(5_000);

    await expect(params).resolves.toEqual(PARAMS);
    expect(paramsEndpoint).toHaveBeenCalledTimes(3);
  });

  // The live indexer's passthrough drops the AbortSignal; an inert signal leaves the wall-clock
  // deadline as the only thing that can release these reads.
  it("moves past reads that never settle", async () => {
    jest.spyOn(AbortSignal, "timeout").mockImplementation(() => new AbortController().signal);
    paramsEndpoint
      .mockReturnValueOnce(new Promise<Response>(() => {}))
      .mockReturnValueOnce(new HttpResponse(new ReadableStream({ start() {} })))
      .mockReturnValueOnce(HttpResponse.json(PARAMS));

    const params = latestParams();
    await jest.advanceTimersByTimeAsync(10_000);

    await expect(params).resolves.toEqual(PARAMS);
    expect(paramsEndpoint).toHaveBeenCalledTimes(3);
  });

  it("gives up after five failed reads", async () => {
    paramsEndpoint.mockImplementation(() => new HttpResponse(null, { status: 404 }));

    const params = latestParams();
    await jest.advanceTimersByTimeAsync(10_000);

    await expect(params).resolves.toBeNull();
    expect(paramsEndpoint).toHaveBeenCalledTimes(5);
  });
});

describe("listTransactions", () => {
  const ADDRESS =
    "addr_test1qq8ac7qqy0vtulyl7wntmsxc6wex80gvcyjy33qffrhm7sh927ysx5sftuw0dlft05dz3c7revpf7jx0xnlcjz3g69mqkt5dmn";
  const STAKE = "stake_test1urj40zgr2gy4788kl54h6x3gu0pukq5lfr8nflufpg5dzas324ywz";
  const STAKE_HASH = "e557890352095f1cf6fd2b7d1a28e3c3cb029f48cf34ff890a28d176";
  const TX = "ab".repeat(32);
  const position = { address: STAKE, slot: 10, tx_index: 0, tx_hash: TX, credential: STAKE_HASH };

  beforeEach(() => {
    jest.useRealTimers();
    registerAddress(ADDRESS, 0);
  });
  afterEach(() => resetRegisteredAddresses());

  // A block lands while the transactions are read: its certificate rows exist only from then on.
  it("reads the stake history after the transactions, so a new vote keeps its certificates", async () => {
    let blockLanded = false;
    const afterBlock = <T>(rows: T[]) => HttpResponse.json(blockLanded ? rows : []);
    server.use(
      http.get(`${YACI_STORE_API}/addresses/${ADDRESS}/transactions`, () => {
        blockLanded = true;
        return HttpResponse.json([{ tx_hash: TX, block_height: 5, block_time: 1_700_000_000 }]);
      }),
      http.get(`${YACI_STORE_API}/txs/${TX}`, () =>
        HttpResponse.json({
          hash: TX,
          inputs: [],
          outputs: [{ tx_hash: TX, output_index: 0, address: ADDRESS, amount: [] }],
          fees: "200000",
          block_height: 5,
        }),
      ),
      http.get(`${YACI_STORE_API}/txs/${TX}/metadata`, () => HttpResponse.json([])),
      http.get(`${YACI_STORE_API}/stake/registrations`, () =>
        afterBlock([
          {
            ...position,
            cert_index: 0,
            credential_type: "ADDR_KEYHASH",
            type: "REG_CERT",
            deposit: 2_000_000,
          },
        ]),
      ),
      http.get(`${YACI_STORE_API}/stake/deregistrations`, () => HttpResponse.json([])),
      http.get(`${YACI_STORE_API}/governance/delegation-votes`, () =>
        afterBlock([
          {
            ...position,
            cert_index: 1,
            cred_type: "ADDR_KEYHASH",
            drep_type: "ABSTAIN",
            drep_hash: null,
          },
        ]),
      ),
    );

    const transactions = await listTransactions([extractPaymentKeyFromAddress(ADDRESS)]);

    expect(transactions).toHaveLength(1);
    expect(transactions?.[0].certificate.stakeRegsConway).toEqual([
      { index: 0, stakeHex: `e0${STAKE_HASH}`, deposit: "2000000" },
    ]);
    expect(transactions?.[0].certificate.voteDelegations).toEqual([
      { index: 1, stakeHex: `e0${STAKE_HASH}`, dRepHex: "2" },
    ]);
  });
});
