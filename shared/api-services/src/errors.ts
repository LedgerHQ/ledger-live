import type { SerializedError } from "@reduxjs/toolkit";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";

export type QueryError =
  | { kind: "network"; status: "FETCH_ERROR" | "TIMEOUT_ERROR" }
  | { kind: "http"; status: number }
  | { kind: "parsing"; originalStatus: number }
  | { kind: "unknown" };

const FETCH_BASE_QUERY_STRING_STATUSES = new Set([
  "FETCH_ERROR",
  "TIMEOUT_ERROR",
  "PARSING_ERROR",
  "CUSTOM_ERROR",
]);

/** Narrows an unknown value, such as a rejection reason, to one of RTK's `FetchBaseQueryError`s. */
export function isFetchBaseQueryError(error: unknown): error is FetchBaseQueryError {
  if (typeof error !== "object" || error === null || !("status" in error)) return false;
  const { status } = error;
  return (
    typeof status === "number" ||
    (typeof status === "string" && FETCH_BASE_QUERY_STRING_STATUSES.has(status))
  );
}

/** Classifies an RTK Query hook's `error` into exactly one kind; `undefined` when there is none. */
export function classifyQueryError(
  error: FetchBaseQueryError | SerializedError | undefined,
): QueryError | undefined {
  if (error === undefined) return undefined;
  if (!isFetchBaseQueryError(error)) return { kind: "unknown" };
  switch (error.status) {
    case "FETCH_ERROR":
    case "TIMEOUT_ERROR":
      return { kind: "network", status: error.status };
    case "PARSING_ERROR":
      return { kind: "parsing", originalStatus: error.originalStatus };
    case "CUSTOM_ERROR":
      return { kind: "unknown" };
    default:
      return { kind: "http", status: error.status };
  }
}
