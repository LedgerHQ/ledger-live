import { ClaudeClientError, type ClaudeErrorKind } from "../errors";
import type { Sdk } from "./loadSdk";

type ErrorClass = abstract new (...args: never[]) => Error;

const kindsMostSpecificFirst = (
  sdk: Sdk,
): ReadonlyArray<readonly [ErrorClass, ClaudeErrorKind]> => [
  [sdk.APIUserAbortError, "aborted"],
  [sdk.APIConnectionTimeoutError, "timeout"],
  [sdk.APIConnectionError, "network"],
  [sdk.AuthenticationError, "unauthorized"],
  [sdk.PermissionDeniedError, "forbidden"],
  [sdk.PaymentRequiredError, "billing"],
  [sdk.NotFoundError, "not-found"],
  [sdk.ContentTooLargeError, "too-large"],
  [sdk.RateLimitError, "rate-limited"],
  [sdk.OverloadedError, "overloaded"],
  [sdk.InternalServerError, "server"],
  [sdk.BadRequestError, "bad-request"],
];

export function toClaudeClientError(error: unknown, sdk: Sdk | undefined): ClaudeClientError {
  if (sdk === undefined || !(error instanceof sdk.APIError)) {
    return new ClaudeClientError("unknown");
  }
  const match = kindsMostSpecificFirst(sdk).find(([ErrorClass]) => error instanceof ErrorClass);
  return new ClaudeClientError(match?.[1] ?? "unknown", {
    status: error.status ?? null,
    requestId: error.requestID ?? null,
  });
}
