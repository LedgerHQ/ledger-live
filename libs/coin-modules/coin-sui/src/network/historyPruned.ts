import { HistoryPrunedError } from "@ledgerhq/coin-module-framework/errors";

const BELOW_EARLIEST_AVAILABLE = /below earliest available/i;
const LOWEST_AVAILABLE_CHECKPOINT = /lowest available checkpoint is (\d+)/i;

function decodeGrpcMessage(message: string): string {
  try {
    return decodeURIComponent(message);
  } catch {
    return message;
  }
}

function parseCheckpointHeight(raw: unknown): number | undefined {
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return undefined;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

function extractLowestAvailableHeight(error: Error, decodedMessage: string): number | undefined {
  const fromMessage = parseCheckpointHeight(LOWEST_AVAILABLE_CHECKPOINT.exec(decodedMessage)?.[1]);
  if (fromMessage !== undefined) return fromMessage;
  if (
    "meta" in error &&
    typeof error.meta === "object" &&
    error.meta !== null &&
    "x-sui-lowest-available-checkpoint" in error.meta
  ) {
    return parseCheckpointHeight(error.meta["x-sui-lowest-available-checkpoint"]);
  }
  return undefined;
}

/**
 * Converts a Sui node's pruned-history error ("requested data below earliest available") into
 * {@link HistoryPrunedError}, extracting `lowestAvailableHeight` when the node reports it.
 *
 * `@protobuf-ts/grpcweb-transport` leaves `grpc-message` percent-encoded on `RpcError.message`,
 * so the message is URI-decoded before matching and before being attached to the returned error.
 */
export function toHistoryPrunedError(error: unknown): HistoryPrunedError | undefined {
  if (!(error instanceof Error)) return undefined;
  if (error.name === "HistoryPrunedError") return undefined;
  const decodedMessage = decodeGrpcMessage(error.message);
  if (!BELOW_EARLIEST_AVAILABLE.test(decodedMessage)) return undefined;
  const lowestAvailableHeight = extractLowestAvailableHeight(error, decodedMessage);
  return new HistoryPrunedError(
    decodedMessage,
    lowestAvailableHeight !== undefined ? { lowestAvailableHeight } : {},
    { cause: error },
  );
}

/** Rethrows `error` as {@link HistoryPrunedError} when it reports pruned Sui history. */
export function rethrowHistoryPruned(error: unknown): never {
  throw toHistoryPrunedError(error) ?? error;
}
