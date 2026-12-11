import { describe, it, expect, beforeAll, afterAll, afterEach } from "bun:test";
import { decode } from "ripple-binary-codec";
import { MockServer } from "../testing/mock-server";
import { MOCK_UPSTREAM_ORIGIN_HEADER, runCli } from "../testing/cli-runner";
import { makeSessionDir } from "../testing/session-fixture";
import { ETH_SYNC_ROUTES } from "../testing/eth-sync-routes";
import {
  MOCK_ETH_DESCRIPTOR,
  MOCK_ETH_ADDRESS,
  MOCK_ETH_PUBKEY,
  MOCK_XRP_ADDRESS,
  MOCK_XRP_DESCRIPTOR,
} from "../testing/constants";

type XrpSubmission = { origin: string | null; blob: string | undefined };

// Routes needed by prepareTransaction (gas estimation, nonce, fee data) in addition to sync.
// The balance route is placed first (before ETH_SYNC_ROUTES) so it overrides the default
// zero-balance route — the send command requires sufficient balance to avoid NotEnoughBalance.
// The root POST route serves the XRPL JSON-RPC calls used by the XRP sync and preparation flow.
const sendRoutes = (onXrpSubmit: (submission: XrpSubmission) => void) => [
  {
    method: "POST",
    match: /^\/$/,
    response: {},
    onRequest: async (request: Request) => {
      const { method, params } = (await request.json()) as {
        method?: string;
        params?: { tx_blob?: string }[];
      };
      if (method === "submit") {
        onXrpSubmit({
          origin: request.headers.get(MOCK_UPSTREAM_ORIGIN_HEADER),
          blob: params?.[0]?.tx_blob,
        });
        return Response.json({
          result: {
            status: "success",
            applied: true,
            engine_result: "tesSUCCESS",
            tx_json: { hash: "A".repeat(64) },
          },
        });
      }
      if (method === "account_info") {
        return Response.json({
          result: {
            status: "success",
            account_data: { Balance: "1000000000", OwnerCount: 0, Sequence: 1 },
          },
        });
      }
      if (method === "server_info") {
        return Response.json({
          result: {
            info: {
              complete_ledgers: "1-20000000",
              validated_ledger: {
                base_fee_xrp: 0.00001,
                reserve_base_xrp: 10,
                reserve_inc_xrp: 2,
              },
            },
          },
        });
      }
      if (method === "ledger") {
        return Response.json({
          result: {
            ledger_index: 20_000_000,
            ledger: {
              ledger_hash: "0xmock-ledger-hash",
              close_time_iso: "2024-01-01T00:00:00.000Z",
            },
          },
        });
      }
      if (method === "account_tx") {
        return Response.json({ result: { transactions: [], marker: undefined } });
      }
      return Response.json({ result: {} });
    },
  },
  {
    method: "GET",
    match: /\/address\/[^/]+\/balance$/,
    response: { balance: "1000000000000000000" }, // 1 ETH
  },
  ...ETH_SYNC_ROUTES,
  {
    method: "GET",
    match: /\/address\/[^/]+\/nonce$/,
    response: { address: MOCK_ETH_ADDRESS, nonce: 0 },
  },
  {
    method: "POST",
    match: /\/tx\/estimate-gas-limit/,
    response: { estimated_gas_limit: "21000" },
  },
  {
    method: "GET",
    match: /\/gastracker\/barometer/,
    response: { low: "1", medium: "2", high: "3", next_base: "1" },
  },
];

describe("send rejects invalid requests before preparing a transaction", () => {
  let requestCount = 0;
  const server = new MockServer([
    {
      match: /^\//,
      status: 500,
      response: {},
      onRequest: () => {
        requestCount++;
      },
    },
  ]);

  let sessionCleanup: (() => void) | undefined;
  beforeAll(() => server.start());
  afterAll(() => server.stop());
  afterEach(() => {
    sessionCleanup?.();
    sessionCleanup = undefined;
    requestCount = 0;
  });

  it.each([false, true])("rejects an XRP tag of zero on Ethereum (dry run: %p)", async dryRun => {
    const fixture = makeSessionDir([{ label: "ethereum-1", descriptor: MOCK_ETH_DESCRIPTOR }]);
    sessionCleanup = fixture.cleanup;
    const { stdout, exitCode } = await runCli(
      [
        "send",
        "ethereum-1",
        "--to",
        "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
        "--amount",
        "0.001 ETH",
        "--destination-tag",
        "0",
        "--output",
        "json",
        ...(dryRun ? ["--dry-run"] : []),
      ],
      {
        WALLET_CLI_MOCK_PORT: String(server.port),
        WALLET_CLI_MOCK_DMK: "1",
        WALLET_CLI_MOCK_DMK_STATE: "no-device-model",
        ...fixture.env,
      },
    );

    expect(exitCode).toBe(1);
    expect(JSON.parse(stdout)).toMatchObject({
      ok: false,
      error: { message: "--destination-tag is only supported for XRP accounts" },
    });
    expect(requestCount).toBe(0);
  });

  it("exits with a clear error when deviceModelId cannot be resolved from the DMK session", async () => {
    const fixture = makeSessionDir([{ label: "ethereum-1", descriptor: MOCK_ETH_DESCRIPTOR }]);
    sessionCleanup = fixture.cleanup;
    const { stdout, exitCode } = await runCli(
      [
        "send",
        "--account",
        "ethereum-1",
        "--to",
        "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
        "--amount",
        "0.001 ETH",
        "--output",
        "json",
      ],
      {
        WALLET_CLI_MOCK_PORT: String(server.port),
        WALLET_CLI_MOCK_DMK: "1",
        WALLET_CLI_MOCK_DMK_STATE: "no-device-model",
        WALLET_CLI_MOCK_APP_RESULTS: JSON.stringify({
          Ethereum: { publicKey: MOCK_ETH_PUBKEY, address: MOCK_ETH_ADDRESS },
        }),
        ...fixture.env,
      },
    );
    expect(exitCode).toBe(1);
    const data = JSON.parse(stdout);
    expect(data.ok).toBe(false);
    expect(data.error.message).toContain("Could not determine device model");
  });
});

describe("send command", () => {
  const submissions: XrpSubmission[] = [];
  const server = new MockServer(sendRoutes(submission => submissions.push(submission)));

  let sessionCleanup: (() => void) | undefined;
  beforeAll(() => server.start());
  afterAll(() => server.stop());
  afterEach(() => {
    sessionCleanup?.();
    sessionCleanup = undefined;
    submissions.length = 0;
  });

  it("json output: exits 0 and returns a dry-run send envelope for ETH", async () => {
    const fixture = makeSessionDir([{ label: "ethereum-1", descriptor: MOCK_ETH_DESCRIPTOR }]);
    sessionCleanup = fixture.cleanup;
    const { stdout, exitCode, stderr } = await runCli(
      [
        "send",
        "--account",
        "ethereum-1",
        "--to",
        "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
        "--amount",
        "0.001 ETH",
        "--dry-run",
        "--output",
        "json",
      ],
      {
        WALLET_CLI_MOCK_PORT: String(server.port),
        WALLET_CLI_MOCK_DMK: "1",
        WALLET_CLI_MOCK_APP_RESULTS: JSON.stringify({
          Ethereum: { publicKey: MOCK_ETH_PUBKEY, address: MOCK_ETH_ADDRESS },
        }),
        ...fixture.env,
      },
    );
    expect(exitCode, `stderr: ${stderr}`).toBe(0);

    const data = JSON.parse(stdout);
    expect(data.command).toBe("send");
    expect(data.network).toBe("ethereum");
    expect(data.dry_run).toBe(true);
    expect(typeof data.recipient).toBe("string");
    expect(typeof data.amount).toBe("string");
    expect(typeof data.fee).toBe("string");
  });

  it("json output: preserves an XRP destination tag in a dry-run send", async () => {
    const fixture = makeSessionDir([{ label: "ripple-1", descriptor: MOCK_XRP_DESCRIPTOR }]);
    sessionCleanup = fixture.cleanup;
    const { stdout, exitCode, stderr } = await runCli(
      [
        "send",
        "--account",
        "ripple-1",
        "--to",
        "rHsMGQEkVNJmpGWs8XUBoTBiAAbwxZN5v3",
        "--amount",
        "1 XRP",
        "--destination-tag",
        "123",
        "--dry-run",
        "--output",
        "json",
      ],
      {
        WALLET_CLI_MOCK_PORT: String(server.port),
        ...fixture.env,
      },
    );
    expect(exitCode, `stdout: ${stdout}\nstderr: ${stderr}`).toBe(0);

    const data = JSON.parse(stdout);
    expect(data.command).toBe("send");
    expect(data.network).toBe("ripple");
    expect(data.dry_run).toBe(true);
    expect(data.destination_tag).toBe(123);
  });

  it("submits an XRP Testnet payment with destination tag zero", async () => {
    const recipient = "rHsMGQEkVNJmpGWs8XUBoTBiAAbwxZN5v3";
    const fixture = makeSessionDir([
      {
        label: "ripple_testnet-1",
        descriptor: MOCK_XRP_DESCRIPTOR.replace(":ripple:", ":ripple_testnet:"),
      },
    ]);
    sessionCleanup = fixture.cleanup;
    const { stdout, exitCode, stderr } = await runCli(
      [
        "send",
        "ripple_testnet-1",
        "--to",
        recipient,
        "--amount",
        "1 XRP",
        "--destination-tag",
        "0",
        "--output",
        "json",
      ],
      {
        WALLET_CLI_MOCK_PORT: String(server.port),
        WALLET_CLI_MOCK_DMK: "1",
        WALLET_CLI_MOCK_APP_RESULTS: JSON.stringify({
          XRP: {
            address: MOCK_XRP_ADDRESS,
            publicKey: MOCK_ETH_PUBKEY,
            signature: "3006020101020101",
          },
        }),
        ...fixture.env,
      },
    );

    expect(exitCode, `stdout: ${stdout}\nstderr: ${stderr}`).toBe(0);
    expect(JSON.parse(stdout.trim().split("\n").at(-1) ?? "")).toMatchObject({
      status: "success",
      network: "ripple_testnet",
    });
    expect(submissions).toHaveLength(1);
    const [submission] = submissions;
    expect(submission.origin).toBe("https://s.altnet.rippletest.net:51234");
    expect(decode(submission.blob ?? "")).toMatchObject({
      TransactionType: "Payment",
      Destination: recipient,
      DestinationTag: 0,
      TxnSignature: "3006020101020101",
    });
  });
});
