/* eslint-disable @typescript-eslint/consistent-type-assertions */
import type { ChainAPI, Config } from "@ledgerhq/coin-solana/network/index";
import { Functions } from "@ledgerhq/coin-solana/utils";
import { Message, MessageV0 } from "@solana/web3.js";
import { flow, isArray, isEqual, isObject, isUndefined, mapValues, omitBy } from "lodash/fp";
import { getMockedMethods } from "./mock-data";
import BigNumber from "bignumber.js";
import { Observable } from "rxjs";
import type { AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import { NotEnoughBalance, RecipientRequired } from "@ledgerhq/ledger-wallet-framework/errors";
import { getSerializedAddressParameters } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { SOLANA_DUMMY_ADDRESS } from "@ledgerhq/coin-solana/constants";
import { craftTransaction } from "@ledgerhq/coin-solana/logic/craftTransaction";
import { combine } from "@ledgerhq/coin-solana/logic/combine";
import type { SolanaCoinConfig } from "@ledgerhq/coin-solana/config";
import { getCurrencyConfiguration } from "../../../config";
import {
  broadcast,
  makeAccountBridgeReceive,
  scanAccounts,
  sync,
} from "../../../bridge/mockHelpers";
import { validateAddress } from "../../../bridge/validateAddress";
import { buildIntentData, computeIntentType, getAssetFromToken } from "./api";
import { transactionToIntent } from "../../../bridge/generic-coin-framework/utils";
import accountRawAssign from "../accountRawAssign";
import type { Transaction } from "../types";

function mockChainAPI(config: Config): ChainAPI {
  const mockedMethods = getMockedMethods();
  const api = new Proxy(
    { config },
    {
      get(target, propKey) {
        // Read off the target: `api[propKey]` would re-enter this trap forever.
        if (propKey in target) {
          return Reflect.get(target, propKey);
        }
        if (propKey === "then") {
          return undefined;
        }
        const method: Functions<ChainAPI> = propKey.toString() as any;
        const mocks = mockedMethods.filter(mock => mock.method === method);
        if (mocks.length === 0) {
          throw new Error(`no mock found for api method: ${method}`);
        }
        return function (...rawArgs: unknown[]) {
          const args = preprocessArgs(method, rawArgs);
          const mock =
            mocks.find(({ params: mockArgs }) => isEqual(args)(mockArgs)) ??
            // The fee never reaches the signed bytes, so any recorded answer will do.
            (method === "getFeeForMessage" ? mocks[0] : undefined);
          if (mock === undefined) {
            const argsJson = JSON.stringify(args);
            throw new Error(`no mock found for api method ${method} with args ${argsJson}`);
          }
          return Promise.resolve(mock.answer);
        };
      },
    },
  );
  return api as ChainAPI;
}

function removeUndefineds(input: unknown): unknown {
  return isObject(input)
    ? isArray(input)
      ? input.map(removeUndefineds)
      : flow(omitBy(isUndefined), mapValues(removeUndefineds))(input)
    : input;
}

function preprocessArgs(method: keyof ChainAPI, args: unknown[]) {
  if (method === "getFeeForMessage") {
    // getFeeForMessage needs some args preprocessing
    if (args.length === 1 && (args[0] instanceof Message || args[0] instanceof MessageV0)) {
      return [Buffer.from(args[0].serialize()).toString("base64")];
    } else {
      throw new Error("unexpected getFeeForMessage function signature");
    }
  }
  if (method === "getSimulationComputeUnits") {
    // getSimulationComputeUnits needs args preprocessing
    // args[0] is instructions array, args[1] is payer PublicKey
    if (args.length === 2) {
      const instructions = args[0] as unknown[];
      const payer = args[1];

      // Serialize the payer PublicKey to string
      const serializedPayer = (payer as { toString?: () => string })?.toString?.() ?? payer;

      // Serialize PublicKey objects in instruction keys to strings
      const serializedInstructions =
        instructions?.map?.(instruction => {
          const inst = instruction as Record<string, unknown>;
          return {
            data: ArrayBuffer.isView(inst.data)
              ? Buffer.from(inst.data.buffer, inst.data.byteOffset, inst.data.byteLength)
              : inst.data,
            keys:
              (inst.keys as unknown[])?.map?.(key => {
                const k = key as Record<string, unknown>;
                return {
                  ...k,
                  pubkey: (k.pubkey as { toString?: () => string })?.toString?.() ?? k.pubkey,
                };
              }) || inst.keys,
            programId:
              (inst.programId as { toString?: () => string })?.toString?.() ?? inst.programId,
          };
        }) || instructions;

      return [serializedInstructions, serializedPayer];
    }
  }
  return removeUndefineds(args);
}

const FAKE_SIGNATURE = "fakeSignatureTlaowosfpqwkpofqkpqwpoesHQv6xHyYwDsrPJvqcSKRJGBLrbE";

const mockedAPI = mockChainAPI({ endpoint: "mock" });

const receive = makeAccountBridgeReceive();

type SolanaMockBridge = AccountBridge<Transaction>;

const createTransaction = (): Transaction => ({
  family: "solana",
  mode: "send",
  amount: new BigNumber(0),
  recipient: "",
  useAllAmount: false,
});

const updateTransaction: SolanaMockBridge["updateTransaction"] = (t, patch) => ({ ...t, ...patch });

// The generic path derives these in `prepareTransaction`; without them a token send would be
// crafted as a native one.
function withTokenAsset(
  account: Parameters<SolanaMockBridge["prepareTransaction"]>[0],
  transaction: Transaction,
): Transaction {
  if (!transaction.subAccountId) return transaction;
  const subAccount = account.subAccounts?.find(sub => sub.id === transaction.subAccountId);
  if (subAccount?.type !== "TokenAccount") return transaction;
  const asset = getAssetFromToken(subAccount.token, account.freshAddress);
  if (!("assetReference" in asset)) return transaction;
  return { ...transaction, assetReference: asset.assetReference, assetOwner: asset.assetOwner };
}

const prepareTransaction: SolanaMockBridge["prepareTransaction"] = (account, transaction) =>
  Promise.resolve(withTokenAsset(account, transaction));

const estimateMaxSpendable: SolanaMockBridge["estimateMaxSpendable"] = ({ account }) =>
  Promise.resolve(account.balance);

const getTransactionStatus: SolanaMockBridge["getTransactionStatus"] = (account, t) => {
  const errors: { amount?: Error; recipient?: Error } = {};
  const estimatedFees = new BigNumber(0);
  const amount = t.useAllAmount ? account.balance : new BigNumber(t.amount);
  const totalSpent = t.subAccountId ? amount : amount.plus(estimatedFees);

  // Opening a token account and revoking a delegation carry no recipient.
  const needsRecipient = t.mode !== "opt-in" && t.mode !== "revoke";
  if (!t.recipient && !t.raw && needsRecipient) errors.recipient = new RecipientRequired("");
  if (totalSpent.gt(account.balance)) errors.amount = new NotEnoughBalance();

  return Promise.resolve({ errors, warnings: {}, estimatedFees, amount, totalSpent });
};

async function signWithMockedChain(
  account: Parameters<SolanaMockBridge["signOperation"]>[0]["account"],
  transaction: Transaction,
) {
  const intent = transactionToIntent(
    account,
    transaction as never,
    computeIntentType as never,
    undefined,
    buildIntentData as never,
  );
  const { transaction: unsigned } = await craftTransaction(
    mockedAPI,
    getCurrencyConfiguration<SolanaCoinConfig>(account.currency.id),
    intent as never,
  );
  return combine(unsigned, [Buffer.from(FAKE_SIGNATURE).toString("hex")]);
}

const signOperation: SolanaMockBridge["signOperation"] = ({ account, transaction }) =>
  new Observable(o => {
    async function main() {
      o.next({ type: "device-signature-requested" });
      const signature = await signWithMockedChain(account, transaction);
      o.next({ type: "device-signature-granted" });
      o.next({
        type: "signed",
        signedOperation: {
          operation: {
            id: `${account.id}--OUT`,
            hash: "",
            type: "OUT",
            value: new BigNumber(transaction.amount),
            fee: new BigNumber(0),
            senders: [account.freshAddress],
            recipients: [transaction.recipient],
            blockHash: null,
            blockHeight: null,
            accountId: account.id,
            date: new Date(),
            extra: {},
          },
          signature,
        },
      });
    }
    main().then(
      () => o.complete(),
      e => o.error(e),
    );
  });

const signRawOperation: SolanaMockBridge["signRawOperation"] = ({ account, transaction }) =>
  signOperation({
    account,
    transaction: { ...createTransaction(), raw: transaction } as Transaction,
    deviceId: "",
  } as Parameters<SolanaMockBridge["signOperation"]>[0]);

const accountBridge: SolanaMockBridge = {
  createTransaction,
  updateTransaction,
  prepareTransaction,
  getTransactionStatus,
  estimateMaxSpendable,
  sync,
  receive,
  signOperation,
  signRawOperation,
  broadcast,
  getSerializedAddressParameters,
  validateAddress,
  getEstimationRecipient: () => SOLANA_DUMMY_ADDRESS,
  // `toAccountRaw` reads these off the bridge, so a mocked account survives a reload.
  ...accountRawAssign,
};

const currencyBridge: CurrencyBridge = {
  preload: () => Promise.resolve({}),
  hydrate: () => {},
  scanAccounts,
};

export default { accountBridge, currencyBridge };
