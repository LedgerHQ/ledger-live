import { Cbor, HttpAgent } from "@icp-sdk/core/agent";
import { IDL } from "@icp-sdk/core/candid";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { IcpCurrencyConfig } from "../config";
import { IcpInvalidConfigError } from "../errors";
import { createMockContext, icpConfig } from "../fixtures/config";
import { broadcast } from "../logic/broadcast";
import { getBlockInfo } from "../logic/getBlockInfo";
import type { IcpIntent } from "../logic/intent";
import { lastBlock } from "../logic/lastBlock";
import { listOperations } from "../logic/listOperations";
import { validateIntentWithStakeAccount } from "../logic/validateIntent";
import { deriveAddressFromPubkey } from "../logic/crypto";
import {
  decodeCanisterIdlArgs,
  getCanisterIdlFunc,
  indexIdlFactory,
  ledgerIdlFactory,
} from "../network/candid";
import {
  DEFAULT_BROADCAST_RETRIES,
  DEFAULT_BROADCAST_RETRY_DELAY_MS,
  DEFAULT_MAX_TX_QUERY,
  DEFAULT_TRANSFER_FEE,
} from "../tuning";
import { createApi } from "./index";

jest.mock("../logic/broadcast");
jest.mock("../logic/getBlockInfo");
jest.mock("../logic/lastBlock");
jest.mock("../logic/listOperations");
jest.mock("../logic/validateIntent");

// The node signatures of a query reply cannot come from a test key, so the agent skips them.
jest.mock("../network/agent", () => ({
  getAgent: (host: string) => HttpAgent.create({ host, verifyQuerySignatures: false }),
}));

const LOCAL_NODE = "http://127.0.0.1:4943";
const ADDRESS = "e8a1474afbed438be8b019c4293b9e01b33075d72757ac715183ae7c7ba77e37";
const balanceFunc = getCanisterIdlFunc(indexIdlFactory, "get_account_identifier_balance");

const contextWith = (fields: Record<string, unknown> = {}) =>
  createMockContext({ ...icpConfig, ...fields } as IcpCurrencyConfig);
const onLocalNode = { gateway: { url: LOCAL_NODE } };
const PUBKEY =
  "0484bf7562262bbd6940085748f3be6afa52ae317155181ece31b66351ccffa4b08cc43d63b2859d469fee15f31c9edb5324266e6fd0407e87382d60fc4511acd8";
const RECIPIENT = "5442dcadb1de34824e0a3000db6228ab21f3ad298caa1d910da0bd56d7f892a5";
const sendIntent = (): IcpIntent => ({
  intentType: "transaction",
  type: "send",
  sender: deriveAddressFromPubkey(PUBKEY),
  senderPublicKey: PUBKEY,
  recipient: RECIPIENT,
  amount: 1_000n,
  asset: { type: "native" },
});

/** The origin of each query the nodes received. */
let queried: string[];

const server = setupServer(
  http.post("*/api/:version/canister/:canisterId/query", ({ request }) => {
    queried.push(new URL(request.url).origin);
    return new HttpResponse(
      Buffer.from(
        Cbor.encode({
          status: "replied",
          reply: { arg: new Uint8Array(IDL.encode(balanceFunc.retTypes, [5n])) },
        }),
      ),
      { headers: { "Content-Type": "application/cbor" } },
    );
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
beforeEach(() => {
  queried = [];
  jest.clearAllMocks();
});

describe("createApi node", () => {
  const api = createApi();

  it("queries the gateway the config names", async () => {
    const balances = await api.getBalance(contextWith(onLocalNode), ADDRESS);

    expect(balances).toEqual([{ value: 5n, asset: { type: "native" } }]);
    expect(queried).toEqual([LOCAL_NODE]);
  });

  it("queries the default gateway with the default config", async () => {
    await api.getBalance(createMockContext(), ADDRESS);

    expect(queried).toEqual(["https://ic0.app"]);
  });

  it("refuses a config that names no gateway, without querying", async () => {
    await expect(api.getBalance(contextWith({ gateway: undefined }), ADDRESS)).rejects.toThrow(
      IcpInvalidConfigError,
    );

    expect(queried).toEqual([]);
  });

  it("broadcasts to the gateway the config names, polling as configured", async () => {
    jest.mocked(broadcast).mockResolvedValue("hash");

    await api.broadcast(
      contextWith({ ...onLocalNode, broadcast: { retries: 3, retryDelayMs: 25 } }),
      "aa",
    );

    expect(broadcast).toHaveBeenCalledWith(LOCAL_NODE, "aa", { retries: 3, retryDelayMs: 25 });
  });

  it("broadcasts with the default polling when the config sets none", async () => {
    jest.mocked(broadcast).mockResolvedValue("hash");

    await api.broadcast(contextWith(onLocalNode), "aa");

    expect(broadcast).toHaveBeenCalledWith(LOCAL_NODE, "aa", {
      retries: DEFAULT_BROADCAST_RETRIES,
      retryDelayMs: DEFAULT_BROADCAST_RETRY_DELAY_MS,
    });
  });

  it("reads the tip, a block and the history from the gateway the config names", async () => {
    const context = contextWith({
      gateway: { url: LOCAL_NODE, maxTxQuery: 250 },
    });

    await api.lastBlock(context);
    await api.getBlockInfo(context, 1);
    await api.listOperations(context, ADDRESS, { minHeight: 0 });

    expect(lastBlock).toHaveBeenCalledWith(LOCAL_NODE);
    expect(getBlockInfo).toHaveBeenCalledWith(LOCAL_NODE, 1);
    expect(listOperations).toHaveBeenCalledWith(LOCAL_NODE, ADDRESS, { minHeight: 0 }, 250);
  });

  it("lists operations with the default page size when the config sets none", async () => {
    await api.listOperations(contextWith(onLocalNode), ADDRESS, { minHeight: 0 });

    expect(listOperations).toHaveBeenCalledWith(
      LOCAL_NODE,
      ADDRESS,
      { minHeight: 0 },
      DEFAULT_MAX_TX_QUERY,
    );
  });

  it("validates with the fee and minimum stake the config names", async () => {
    await api.validateIntent(
      contextWith({
        ...onLocalNode,
        fees: { transferFee: 5_000 },
        staking: { minNeuronStake: 200_000_000 },
      }),
      {} as IcpIntent,
      [],
    );

    const [resolveHost, , , params] = jest.mocked(validateIntentWithStakeAccount).mock.calls[0];
    expect(resolveHost()).toBe(LOCAL_NODE);
    expect(params).toEqual({ transferFee: 5_000n, minNeuronStake: 200_000_000n });
  });

  it("estimates the fee the config names", async () => {
    expect(
      await api.estimateFees(contextWith({ fees: { transferFee: 5_000 } }), sendIntent()),
    ).toEqual({ value: 5_000n });
    expect(await api.estimateFees(createMockContext(), sendIntent())).toEqual({
      value: BigInt(DEFAULT_TRANSFER_FEE),
    });
  });

  it("estimates a neuron command at no fee, whatever the transfer fee of the config holds", async () => {
    const intent = {
      ...sendIntent(),
      intentType: "staking",
      type: "start_dissolving",
    } as unknown as IcpIntent;

    expect(await api.estimateFees(contextWith({ fees: { transferFee: null } }), intent)).toEqual({
      value: 0n,
    });
  });

  it("crafts a transfer that carries the fee the config names", async () => {
    const context = contextWith({ fees: { transferFee: 5_000 } });

    const { transaction } = await api.craftTransaction(context, sendIntent(), {
      customFees: { value: 5_000n },
    });
    const { content } = Cbor.decode<{ content: { arg: Uint8Array } }>(
      Buffer.from(transaction, "hex"),
    );
    const [request] = decodeCanisterIdlArgs<[{ fee: { e8s: bigint } }]>(
      getCanisterIdlFunc(ledgerIdlFactory, "transfer"),
      content.arg,
    );
    expect(request.fee.e8s).toBe(5_000n);
    await expect(
      api.craftTransaction(context, sendIntent(), {
        customFees: { value: BigInt(DEFAULT_TRANSFER_FEE) },
      }),
    ).rejects.toThrow(/fee must be/);
  });
});
