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
    });
    return undefined;
  }
  return parsed.data.operations;
}
