import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import network from "@ledgerhq/live-network";
import type { Account, SignOperationEvent } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { lastValueFrom } from "rxjs";
import { toArray } from "rxjs/operators";
import { getCoinModuleApi } from "../../bridge/generic-coin-framework/api";
import { genericPrepareTransaction } from "../../bridge/generic-coin-framework/prepareTransaction";
import { genericSignOperation } from "../../bridge/generic-coin-framework/signOperation";
import type { GenericTransaction } from "../../bridge/generic-coin-framework/types";
import { getBridgeApi } from "../../bridge/generic-coin-framework/bridge";
import filecoinBridge from "./bridge/api";
import { createLocalFilecoinApi } from "./coinModuleApi";

jest.mock("@ledgerhq/live-network");
jest.mock("@ledgerhq/live-network/cache", () => ({ makeLRUCache: <T>(fn: T) => fn }));
jest.mock("../../bridge/generic-coin-framework/api", () => ({ getCoinModuleApi: jest.fn() }));
jest.mock("../../bridge/generic-coin-framework/bridge", () => ({ getBridgeApi: jest.fn() }));

const currency = getCryptoCurrencyById("filecoin");
const NETWORK_NONCE = 9;

const estimationAtPrepare = { gas_fee_cap: "101", gas_limit: 202, gas_premium: "3", nonce: 4 };
// Whatever the network answers once signing starts: a call that reaches it would change the gas.
const estimationAtSign = {
  gas_fee_cap: "9001",
  gas_limit: 9002,
  gas_premium: "9003",
  nonce: NETWORK_NONCE,
};

const SENDER = "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za";
const RECIPIENT = "0x689c9b3232210aa9b84ef444d0ef35d11102ad1f";

type EstimateRequest = { from: string; to: string };

describe("Filecoin send on the generic framework", () => {
  const estimateRequests: EstimateRequest[] = [];
  let signing = false;
  const signedPayloads: string[] = [];
  const signer = {
    getAddress: jest.fn().mockResolvedValue({ publicKey: "pubkey" }),
    signTransaction: jest.fn(async (_path: string, unsigned: string) => {
      signedPayloads.push(unsigned);
      return "c2ln";
    }),
  };
  const signerContext = jest.fn(
    async (_deviceId: string, callback: (s: typeof signer) => unknown) => callback(signer),
  );

  beforeEach(() => {
    jest.clearAllMocks();
    estimateRequests.length = 0;
    signing = false;
    signedPayloads.length = 0;
    jest.mocked(getCoinModuleApi).mockResolvedValue(createLocalFilecoinApi("filecoin") as never);
    jest.mocked(getBridgeApi).mockResolvedValue(filecoinBridge(currency));
  });

  function runSend(pendingNonces: number[]) {
    const sender = SENDER;
    jest.mocked(network).mockImplementation((async (request: { data: string }) => {
      const body: EstimateRequest = JSON.parse(request.data);
      estimateRequests.push(body);
      return { data: signing ? estimationAtSign : estimationAtPrepare };
    }) as never);

    const account = {
      id: "filecoin-account",
      currency,
      freshAddress: sender,
      freshAddressPath: "44'/461'/0'/0/0",
      derivationMode: "",
      xpub: "",
      balance: new BigNumber(10 ** 18),
      spendableBalance: new BigNumber(10 ** 18),
      subAccounts: [],
      pendingOperations: pendingNonces.map(nonce => ({
        transactionSequenceNumber: new BigNumber(nonce),
      })),
    } as unknown as Account;
    const draft = {
      family: "filecoin",
      mode: "send",
      amount: new BigNumber(1000),
      recipient: RECIPIENT,
      fees: null,
    } as unknown as GenericTransaction;

    return { account, draft, sender };
  }

  async function prepareAndSign(pendingNonces: number[]) {
    const { account, draft, sender } = runSend(pendingNonces);
    const prepared = await genericPrepareTransaction("filecoin", "local")(account, draft);
    const callsBeforeSigning = estimateRequests.length;
    signing = true;
    const events: SignOperationEvent[] = await lastValueFrom(
      genericSignOperation(
        "filecoin",
        "local",
      )(signerContext as never)({
        account,
        transaction: prepared,
        deviceId: "",
      }).pipe(toArray()),
    );
    const signTimeRequests = estimateRequests.slice(callsBeforeSigning);
    const [payload] = signedPayloads;
    return { events, signTimeRequests, sender, message: JSON.parse(payload).message };
  }

  it("signs the gas of the estimation made at prepare time", async () => {
    const { message, events } = await prepareAndSign([]);

    expect(events.map(event => event.type)).toContain("signed");
    expect(message.gasFeeCap).toBe("101");
    expect(message.gasLimit).toBe(202);
    expect(message.gasPremium).toBe("3");
  });

  it("reads only the nonce at sign time and estimates nothing for the transfer", async () => {
    const { signTimeRequests, sender } = await prepareAndSign([]);

    expect(signTimeRequests).toEqual([{ from: sender, to: sender }]);
  });

  it("signs the network nonce chosen by the framework", async () => {
    const { message } = await prepareAndSign([]);

    expect(message.nonce).toBe(NETWORK_NONCE);
  });

  it("signs the nonce after the pending operations", async () => {
    const { message } = await prepareAndSign([NETWORK_NONCE]);

    expect(message.nonce).toBe(NETWORK_NONCE + 1);
  });
});
