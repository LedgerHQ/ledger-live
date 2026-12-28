import {
  MIN_ALPHANUMERIC_IDENTIFIER_LENGTH,
  MIN_BASE64URL_IDENTIFIER_LENGTH,
  REDACTED,
  isAlphanumericIdentifier,
  isBase64UrlIdentifier,
} from "./internals/identifiers";

// An id can follow the escape of another character, as in `%20js:2:…`, and be encoded more than once.
const ACCOUNT_ID =
  /(?<=\b|%(?:25)*[\dA-F]{2})[a-z]\w*:\d+:[\w-]+:[^\s:"'`,;()[\]{}<>][^\s"'`,;()[\]{}<>]*/gi;
const ENCODED_ACCOUNT_ID =
  /(?<=\b|%(?:25)*[\dA-F]{2})[a-z]\w*%(?:25)*3A\d+%(?:25)*3A[\w-]+%(?:25)*3A[^\s:"'`,;()[\]{}<>&#?/=]+/gi;
const ALPHANUMERIC_RUN = new RegExp(
  String.raw`[\dA-Za-z]{${MIN_ALPHANUMERIC_IDENTIFIER_LENGTH},}`,
  "g",
);
// By shape, as each coin has its own prefix: xpub, Ltub, dgub, drkv… Its 82 bytes always make 111 or
// 112 base58 characters, where a Byron address of Cardano has 104. The run can also hold the end of
// an escape before the key, as in `%3Dxpub…` or `\nxpub…`.
// The hexadecimal of a transaction has that shape too where it holds no 0, even after the x of 0x.
const EXTENDED_PUBLIC_KEY =
  /(?<![1-9A-HJ-NP-Za-km-z])(?!x?[\dA-Fa-f]{99})[1-9A-HJ-NP-Za-km-z]{111,116}(?![1-9A-HJ-NP-Za-km-z])/g;
const BASE64URL_RUN = new RegExp(String.raw`[\w-]{${MIN_BASE64URL_IDENTIFIER_LENGTH},}`, "g");

const DESCRIPTOR_TYPES = new Set(["utxo", "address"]);

// `account:2:<type>:<network>:<key>:<path>`
const scrubAccountDescriptor = (descriptor: string): string => {
  const [purpose, version, type, network, key] = descriptor.split(":");
  return key ? [purpose, version, type, network, REDACTED].join(":") : descriptor;
};

// `js:2:<currency>:<address>:<derivation mode>[:<custom data>]`
const scrubAccountId = (accountId: string): string => {
  const [type, version, currency, , derivationMode, ...customData] = accountId.split(":");
  if (DESCRIPTOR_TYPES.has(currency)) return scrubAccountDescriptor(accountId);

  const scrubbed = [type, version, currency, REDACTED];
  if (derivationMode !== undefined) scrubbed.push(derivationMode);
  if (customData.length > 0) scrubbed.push(REDACTED);
  return scrubbed.join(":");
};

const scrubEncodedAccountId = (encodedId: string): string =>
  encodedId
    .replace(/%(?:25)*3A/gi, ":")
    .replace(ACCOUNT_ID, scrubAccountId)
    .replaceAll(":", "%3A");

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

/**
 * Replaces only what identifies a whole account with `[redacted]`: the address and the custom data
 * of an account id, the key and the path of an account descriptor, both URL-encoded or not, and a
 * base58 extended public key. Unlike `scrubText`, it keeps the bare addresses, transaction hashes and
 * signed transactions that a failure is investigated with.
 */
export function scrubAccountIdentifiers(text: string): string {
  return text
    .replace(ACCOUNT_ID, scrubAccountId)
    .replace(ENCODED_ACCOUNT_ID, scrubEncodedAccountId)
    .replace(EXTENDED_PUBLIC_KEY, REDACTED);
}
