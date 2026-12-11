import { classifyKeyRingError, keyRingErrorForDisplay } from "@features/platform-key-ring";
import { ErrorType } from "../hooks/type.hooks";

export const isNoTrustchainError = (error: Error) =>
  error.message.includes(ErrorType.NO_TRUSTCHAIN);

/** The backend refused a request because this instance is no longer a member of the key tree. */
export const isUnauthorizedMemberError = (error: Error) =>
  classifyKeyRingError(error) === "not-member";

/** The protocol reported the key tree as gone, whether the client wrapped the error or not. */
export const isTreeNotFoundError = (error: Error) =>
  keyRingErrorForDisplayView(error).name === "TrustchainNotFound";

/** `keyRingErrorForDisplay`, typed for the error views: an `Error` in, an `Error` out. */
export function keyRingErrorForDisplayView(error: Error): Error {
  const displayed = keyRingErrorForDisplay(error);
  return displayed instanceof Error ? displayed : error;
}
