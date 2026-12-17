import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { FilecoinFeeEstimationFailed } from "@ledgerhq/coin-filecoin/errors";
import { FILECOIN_ESTIMATION_FAILED_PARAMETER } from "@ledgerhq/coin-filecoin/logic/transaction/estimateFees";
import network from "@ledgerhq/live-network";
import type { Account, SignOperationEvent } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { lastValueFrom } from "rxjs";
import { toArray } from "rxjs/operators";
import { getCoinModuleApi } from "../../bridge/generic-coin-framework/api";
import { genericGetTransactionStatus } from "../../bridge/generic-coin-framework/getTransactionStatus";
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
  let estimationFails = false;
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
    estimationFails = false;
    signedPayloads.length = 0;
    jest.mocked(getCoinModuleApi).mockResolvedValue(createLocalFilecoinApi("filecoin") as never);
    jest.mocked(getBridgeApi).mockResolvedValue(filecoinBridge(currency));
  });

  function runSend(pendingNonces: number[], balance = new BigNumber(10 ** 18)) {
    const sender = SENDER;
    jest.mocked(network).mockImplementation((async (request: { data: string }) => {
      const body: EstimateRequest = JSON.parse(request.data);
      estimateRequests.push(body);
      if (estimationFails && !signing) throw new Error("simulation failed");
      return { data: signing ? estimationAtSign : estimationAtPrepare };
    }) as never);

    const account = {
      id: "filecoin-account",
      currency,
      freshAddress: sender,
      freshAddressPath: "44'/461'/0'/0/0",
      derivationMode: "",
      xpub: "",
      balance,
      spendableBalance: balance,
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

  describe("native send max", () => {
    // Gas that depends on the transferred value, as for an InvokeEVM recipient: a zero draft
    // amount is estimated lower than the final one.
    const gasLimitFor = (value: string) => (value === "0" ? 100 : 300);

    it("signs the gas estimated for the final max amount, not for the draft one", async () => {
      const { account, draft } = runSend([]);
      const estimatedValues: string[] = [];
      jest.mocked(network).mockImplementation((async (request: { data: string }) => {
        const body: { value?: string } = JSON.parse(request.data);
        estimatedValues.push(body.value ?? "0");
        return {
          data: { ...estimationAtPrepare, gas_limit: gasLimitFor(body.value ?? "0") },
        };
      }) as never);

      // The bridge hook prepares again on every new transaction reference, until it is stable.
      let prepared = {
        ...draft,
        amount: new BigNumber(0),
        useAllAmount: true,
      } as GenericTransaction;
      for (let pass = 0; pass < 5; pass++) {
        const next = await genericPrepareTransaction("filecoin", "local")(account, prepared);
        if (next === prepared) break;
        prepared = next;
      }

      expect(estimatedValues.at(-1)).toBe(prepared.amount.toFixed());
      expect(prepared.amount.gt(0)).toBe(true);

      signing = true;
      await lastValueFrom(
        genericSignOperation(
          "filecoin",
          "local",
        )(signerContext as never)({ account, transaction: prepared, deviceId: "" }).pipe(toArray()),
      );
      expect(JSON.parse(signedPayloads[0]).message.gasLimit).toBe(
        gasLimitFor(prepared.amount.toFixed()),
      );
    });
  });

  describe("status of a send whose estimation failed", () => {
    async function prepareWithFailedEstimation(balance?: BigNumber) {
      estimationFails = true;
      const { account, draft } = runSend([], balance);
      const prepared = await genericPrepareTransaction("filecoin", "local")(account, draft);
      return { account, prepared };
    }

    it("carries the fallback marker from the estimation to the prepared transaction", async () => {
      const { prepared } = await prepareWithFailedEstimation();

      expect(prepared.feeParameters).toEqual({ [FILECOIN_ESTIMATION_FAILED_PARAMETER]: true });
    });

    it("rejects the status of a funded account, so the send is prepared again", async () => {
      const { account, prepared } = await prepareWithFailedEstimation();

      await expect(
        genericGetTransactionStatus("filecoin", "local")(account, prepared),
      ).rejects.toBeInstanceOf(FilecoinFeeEstimationFailed);
    });

    it("reports the balance error of an account that cannot pay the fallback fee", async () => {
      const { account, prepared } = await prepareWithFailedEstimation(new BigNumber(0));

      const status = await genericGetTransactionStatus("filecoin", "local")(account, prepared);

      expect(status.errors.amount).toBeInstanceOf(Error);
      expect(status.errors.fees).toBeUndefined();
    });

    it("validates the send once the estimation succeeds", async () => {
      const { account, draft } = runSend([]);
      const prepared = await genericPrepareTransaction("filecoin", "local")(account, draft);

      const status = await genericGetTransactionStatus("filecoin", "local")(account, prepared);

      expect(status.errors).toEqual({});
    });
  });
});
