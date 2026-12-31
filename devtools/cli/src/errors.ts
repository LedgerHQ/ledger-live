export type CliErrorCode =
  | "USAGE"
  | "INVALID_VALUE"
  | "RELAY_UNREACHABLE"
  | "NO_APP"
  | "SEVERAL_APPS"
  | "NO_ANSWER"
  | "UNREADABLE_STATE"
  | "UNKNOWN_FLAG"
  | "STILL_NOT_APPLIED";

/** A failure the caller can act on: its code and message are printed without a stack trace. */
export class CliError extends Error {
  override name = "CliError";
  readonly code: CliErrorCode;

  constructor(code: CliErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
  }
}
