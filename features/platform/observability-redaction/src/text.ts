import {
  MIN_ALPHANUMERIC_IDENTIFIER_LENGTH,
  MIN_BASE64URL_IDENTIFIER_LENGTH,
  REDACTED,
  isAlphanumericIdentifier,
  isBase64UrlIdentifier,
} from "./internals/identifiers";

const ACCOUNT_ID =
  /\b([a-z]\w*:\d+:[\w-]+:)[^\s:"'`,;()[\]{}<>]+(:[^\s:"'`,;()[\]{}<>]*)?(:[^\s"'`,;()[\]{}<>]*)?/gi;
const ALPHANUMERIC_RUN = new RegExp(
  String.raw`[\dA-Za-z]{${MIN_ALPHANUMERIC_IDENTIFIER_LENGTH},}`,
  "g",
);
const BASE64URL_RUN = new RegExp(String.raw`[\w-]{${MIN_BASE64URL_IDENTIFIER_LENGTH},}`, "g");

const scrubAccountId = (
  _match: string,
  prefix: string,
  derivationMode = "",
  customData = "",
): string => {
  const redactedCustomData = customData ? `:${REDACTED}` : "";
  return `${prefix}${REDACTED}${derivationMode}${redactedCustomData}`;
};

/**
 * Replaces each identifier of a free text, such as an error message or a stack, with `[redacted]`:
 * - the address and the custom data of an account id (`js:2:bitcoin:[redacted]:native_segwit`);
 * - an alphanumeric run of 25 characters or more that mixes letters and digits (addresses,
 *   extended public keys, transaction hashes), or a URL-safe base64 run of 40 characters or more.
 *
 * The rest of the text is kept as it is, and scrubbing a scrubbed text changes nothing.
 */
export function scrubText(text: string): string {
  return text
    .replace(ACCOUNT_ID, scrubAccountId)
    .replace(BASE64URL_RUN, run => (isBase64UrlIdentifier(run) ? REDACTED : run))
    .replace(ALPHANUMERIC_RUN, run => (isAlphanumericIdentifier(run) ? REDACTED : run));
}
