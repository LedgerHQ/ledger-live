import { z } from "zod";
import { logA4 } from "../log";
import { COIN_FRAMEWORK_OPERATIONS_EVENT } from "./types";
import type {
  A4CoinFrameworkOperation,
  A4CoinFrameworkOperationsEventData,
  A4OperationView,
} from "./types";
import { normalizeAccountKey } from "./utils";

const SIGNED_INTEGER = /^-?\d+$/;

export function isSignedInteger(value: string): boolean {
  return SIGNED_INTEGER.test(value);
}

const AssetSchema = z.looseObject({
  type: z.string(),
  assetReference: z.string().optional(),
  assetOwner: z.string().optional(),
});

const OperationSchema = z.looseObject({
  type: z.string(),
  value: z.string().regex(SIGNED_INTEGER),
  asset: AssetSchema,
  senders: z.array(z.string()),
  recipients: z.array(z.string()),
  details: z.record(z.string(), z.unknown()).optional(),
  fees: z.string().regex(SIGNED_INTEGER).optional(),
  feesAsset: AssetSchema.optional(),
  failed: z.boolean().optional(),
  feesPayer: z.string().optional(),
});

const EventDataSchema: z.ZodType<A4CoinFrameworkOperationsEventData> = z.looseObject({
  operations: z.array(OperationSchema),
});

export function findCoinFrameworkOperations(
  a4Op: A4OperationView,
  address: string,
  chain?: string,
): A4CoinFrameworkOperation[] | undefined {
  const accountKey = normalizeAccountKey(address);
  const part = a4Op.parts?.find(candidate => {
    return (
      candidate.type === "event" &&
      candidate.eventPath === COIN_FRAMEWORK_OPERATIONS_EVENT &&
      normalizeAccountKey(candidate.address) === accountKey
    );
  });
  if (part?.type !== "event") return undefined;

  const parsed = EventDataSchema.safeParse(part.eventData);
  if (!parsed.success) {
    logA4({
      level: "warn",
      message: `Invalid ${COIN_FRAMEWORK_OPERATIONS_EVENT} event for ${a4Op.tx.hash}: ${parsed.error.issues[0].path.join(".")}: ${parsed.error.issues[0].message}`,
      decision: "operations_event_invalid",
      chain,
    });
    return undefined;
  }
  const needsTransactionFees = parsed.data.operations.some(op => op.fees === undefined);
  if (needsTransactionFees && !isSignedInteger(a4Op.fees)) {
    logA4({
      level: "warn",
      message: `Invalid fees "${String(a4Op.fees).slice(0, 40)}" for ${a4Op.tx.hash}, ignoring its ${COIN_FRAMEWORK_OPERATIONS_EVENT} event`,
      decision: "operations_event_invalid_fees",
      chain,
    });
    return undefined;
  }
  const inheritsNonNativeFee =
    !!a4Op.feeAsset &&
    a4Op.feeAsset !== "native" &&
    parsed.data.operations.some(op => op.fees === undefined && op.feesAsset === undefined);
  if (inheritsNonNativeFee) {
    logA4({
      level: "warn",
      message: `${a4Op.tx.hash} pays its fee in ${a4Op.feeAsset} but an item of its ${COIN_FRAMEWORK_OPERATIONS_EVENT} event gives neither fees nor fees asset, ignoring the event`,
      decision: "operations_event_inherited_non_native_fee",
      chain,
    });
    return undefined;
  }
  return parsed.data.operations;
}
