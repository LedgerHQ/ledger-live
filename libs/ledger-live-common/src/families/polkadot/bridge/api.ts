import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { buildOptimisticOperation } from "@ledgerhq/coin-polkadot/bridge/buildOptimisticOperation";
import type { PolkadotCoinConfig } from "@ledgerhq/coin-polkadot/config";
import polkadotAPI from "@ledgerhq/coin-polkadot/network";
import type {
  PolkadotAccount,
  PolkadotOperationMode,
  PolkadotTxData,
  Transaction as PolkadotTransaction,
} from "@ledgerhq/coin-polkadot/types";
import type {
  BridgeApi,
  FamilyAccountShape,
  OptimisticOperationDescriptor,
} from "@ledgerhq/ledger-wallet-framework/api/types";
import type { Account, Operation, OperationType } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { buildContext } from "../../../bridge/generic-coin-framework/api/context";

const POLKADOT_MODES: ReadonlySet<string> = new Set<PolkadotOperationMode>([
  "send",
  "bond",
  "unbond",
  "rebond",
  "withdrawUnbonded",
  "setController",
  "nominate",
  "chill",
  "claimReward",
]);

const FEE_VALUED_OPERATION_TYPES: ReadonlySet<OperationType> = new Set<OperationType>([
  "BOND",
  "UNBOND",
  "WITHDRAW_UNBONDED",
  "NOMINATE",
  "CHILL",
  "SET_CONTROLLER",
]);

type PolkadotFamilySpecificData = {
  polkadotMode?: PolkadotOperationMode;
  validators?: string[];
  era?: string | null;
  rewardDestination?: string | null;
  numSlashingSpans?: number;
  isFirstBond?: boolean;
};

function getFamilySpecificData(
  transaction: Record<string, unknown>,
): PolkadotFamilySpecificData | undefined {
  const raw = transaction.familySpecificData;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  return raw as PolkadotFamilySpecificData;
}

export function computeIntentType(transaction: Record<string, unknown>): PolkadotOperationMode {
  const familySpecificData = getFamilySpecificData(transaction);
  if (familySpecificData?.polkadotMode && POLKADOT_MODES.has(familySpecificData.polkadotMode)) {
    return familySpecificData.polkadotMode;
  }

  const mode = transaction.mode as string | undefined;
  if (mode === undefined || mode === "send") return "send";
  if (POLKADOT_MODES.has(mode)) return mode as PolkadotOperationMode;

  switch (mode) {
    case "stake":
      return "bond";
    case "unstake":
      return "unbond";
    case "delegate":
      return "nominate";
    case "undelegate":
      return "chill";
    case "withdraw":
    case "finalize_unstake":
      return "withdrawUnbonded";
    default:
      throw new Error(`Unsupported Polkadot transaction mode: ${mode}`);
  }
}

export function buildIntentData(transaction: Record<string, unknown>): PolkadotTxData {
  const mode = computeIntentType(transaction);
  const familySpecificData = getFamilySpecificData(transaction);

  return {
    type: "polkadot",
    mode,
    ...(Array.isArray(familySpecificData?.validators)
      ? { validators: familySpecificData.validators }
      : {}),
    ...(familySpecificData?.era !== undefined ? { era: familySpecificData.era } : {}),
    ...(familySpecificData?.rewardDestination !== undefined
      ? { rewardDestination: familySpecificData.rewardDestination }
      : {}),
    ...(typeof familySpecificData?.numSlashingSpans === "number"
      ? { numSlashingSpans: familySpecificData.numSlashingSpans }
      : {}),
    ...(typeof familySpecificData?.isFirstBond === "boolean"
      ? { isFirstBond: familySpecificData.isFirstBond }
      : {}),
  };
}

const OPTIMISTIC_TYPES: Record<PolkadotOperationMode, OperationType> = {
  send: "OUT",
  bond: "BOND",
  rebond: "BOND",
  unbond: "UNBOND",
  withdrawUnbonded: "WITHDRAW_UNBONDED",
  nominate: "NOMINATE",
  chill: "CHILL",
  setController: "SET_CONTROLLER",
  claimReward: "FEES",
};

export function describeOptimisticOperation(
  _mode: string,
  account: Account,
  transaction: Record<string, unknown>,
): OptimisticOperationDescriptor | undefined {
  const polkadotMode = computeIntentType(transaction);
  const fees = BigNumber.isBigNumber(transaction.fees) ? transaction.fees : new BigNumber(0);
  const legacyTransaction = {
    ...transaction,
    mode: polkadotMode,
    validators: getFamilySpecificData(transaction)?.validators,
  } as unknown as PolkadotTransaction;
  const { extra } = buildOptimisticOperation(account as PolkadotAccount, legacyTransaction, fees);
  const type = OPTIMISTIC_TYPES[polkadotMode];
  return polkadotMode === "send" ? { type, extra } : { type, value: fees, extra };
}

export function adaptOperations(_address: string, operations: Operation[]): Operation[] {
  return operations.map(op =>
    FEE_VALUED_OPERATION_TYPES.has(op.type) && op.value.isZero() ? { ...op, value: op.fee } : op,
  );
}

export function buildAccountShape(
  currency: CryptoCurrency,
): (address: string) => Promise<FamilyAccountShape> {
  return async (address: string): Promise<FamilyAccountShape> => {
    const context = buildContext<PolkadotCoinConfig>(currency.id);
    const config = await context.config();
    const {
      nonce,
      controller,
      stash,
      lockedBalance,
      unlockedBalance,
      unlockingBalance,
      unlockings,
      nominations,
      numSlashingSpans,
    } = await polkadotAPI.getAccount(context.logger, config, address, currency.id);

    return {
      polkadotResources: {
        nonce,
        controller,
        stash,
        lockedBalance,
        unlockedBalance,
        unlockingBalance,
        unlockings,
        nominations,
        numSlashingSpans,
      },
    };
  };
}

export default function polkadotBridge(currency: CryptoCurrency): BridgeApi {
  return {
    accountSequenceSupported: true,
    computeIntentType,
    buildIntentData,
    buildAccountShape: buildAccountShape(currency),
    describeOptimisticOperation,
    adaptOperations,
  };
}
