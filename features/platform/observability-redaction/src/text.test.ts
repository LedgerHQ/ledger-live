import { scrubAccountIdentifiers, scrubText } from "./text";

const EXTENDED_PUBLIC_KEY = "xpub6TestExtendedPublicKeyForUnitTests0123456789";
const EVM_ADDRESS = `0x${"a1b2".repeat(10)}`;
const URL_SAFE_TON_ADDRESS = `UQ${"Ab3Cd4Ef".repeat(4)}-Gh5_Ij6`;
const BTC_ACCOUNT_ID = `js:2:bitcoin:${EXTENDED_PUBLIC_KEY}:native_segwit`;
const FULL_LENGTH_EXTENDED_KEY = `xpub6C${"TestKey".repeat(15)}`;
const HERMES_STACK_FRAME =
  "at save (address at /private/var/containers/Bundle/Application/8EBB0360-533D-4555-8529-9D86765DBFD4/ledgerlivemobile.app/main.jsbundle:1:30494141)";

describe("scrubText", () => {
  it.each([
    [
      "the address of a quoted account id",
      `MMKV.set(...): Failed to set value for key "accounts.active.${BTC_ACCOUNT_ID}"!`,
      'MMKV.set(...): Failed to set value for key "accounts.active.js:2:bitcoin:[redacted]:native_segwit"!',
    ],
    [
      "a short address in an account id",
      "Failed to decode account js:2:hedera:0.0.1234:hederaBip44",
      "Failed to decode account js:2:hedera:[redacted]:hederaBip44",
    ],
    [
      "the address and the custom data of an account id",
      "js:2:aleo:aleo1testaddress:aleoBip44:AViewKeyForUnitTests",
      "js:2:aleo:[redacted]:aleoBip44:[redacted]",
    ],
    ["a bare extended public key", `invalid key ${EXTENDED_PUBLIC_KEY}`, "invalid key [redacted]"],
    ["a bare address", `no balance for ${EVM_ADDRESS}`, "no balance for [redacted]"],
    [
      "a URL-safe base64 address with a long alphanumeric part",
      `no wallet for ${URL_SAFE_TON_ADDRESS}`,
      "no wallet for [redacted]",
    ],
  ])("should redact %s", (_, text, expected) => {
    expect(scrubText(text)).toBe(expected);
  });

  it.each([
    ["a plain error message", 'MMKV.set(...): Failed to set value for key "settings"!'],
    ["a stack frame", HERMES_STACK_FRAME],
    ["a URL", "https://explorers.example/blockchain/v4/btc/fees"],
  ])("should keep %s", (_, text) => {
    expect(scrubText(text)).toBe(text);
  });

  it("should change nothing in a scrubbed text", () => {
    const scrubbed = scrubText(`key "accounts.active.${BTC_ACCOUNT_ID}" and ${EVM_ADDRESS}`);
    expect(scrubText(scrubbed)).toBe(scrubbed);
  });
});

describe("scrubAccountIdentifiers", () => {
  it.each([
    [
      "the address of an account id",
      `Failed to decode account js:2:bitcoin:${FULL_LENGTH_EXTENDED_KEY}:native_segwit`,
      "Failed to decode account js:2:bitcoin:[redacted]:native_segwit",
    ],
    [
      "a bare extended public key",
      `invalid key ${FULL_LENGTH_EXTENDED_KEY}!`,
      "invalid key [redacted]!",
    ],
    [
      "an extended public key whose prefix is not xpub",
      `invalid key drkv12${"TestKey".repeat(15)}`,
      "invalid key [redacted]",
    ],
    [
      "the extended public key of an encoded account id",
      `GET /tokens?id=js%3A2%3Abitcoin%3A${FULL_LENGTH_EXTENDED_KEY}%3Anative_segwit`,
      "GET /tokens?id=js%3A2%3Abitcoin%3A[redacted]%3Anative_segwit",
    ],
    [
      "the address of an encoded account id",
      `GET /tokens?id=js%3A2%3Aethereum%3A${EVM_ADDRESS}%3A&limit=10 failed`,
      "GET /tokens?id=js%3A2%3Aethereum%3A[redacted]%3A&limit=10 failed",
    ],
    [
      "the address and the custom data of an encoded account id",
      "no balance for js%3a2%3aaleo%3aaleo1address%3aaleo%3aAViewKey1secret",
      "no balance for js%3A2%3Aaleo%3A[redacted]%3Aaleo%3A[redacted]",
    ],
    [
      "an account id in an encoded query",
      `ledgerlive%3A%2F%2Fearn%3FaccountId%3Djs%3A2%3Aethereum%3A${EVM_ADDRESS}%3A`,
      "ledgerlive%3A%2F%2Fearn%3FaccountId%3Djs%3A2%3Aethereum%3A[redacted]%3A",
    ],
    [
      "the key and the path of an account descriptor",
      `no source for account:2:address:ethereum:${EVM_ADDRESS}:m/44h/60h/0h/0/0`,
      "no source for account:2:address:ethereum:[redacted]",
    ],
    [
      "the key and the path of an encoded account descriptor",
      `GET /sync?id=account%3A2%3Aaddress%3Aethereum%3A${EVM_ADDRESS}%3Am%2F44h%2F60h%2F0h%2F0%2F0&limit=1`,
      "GET /sync?id=account%3A2%3Aaddress%3Aethereum%3A[redacted]&limit=1",
    ],
    [
      "an account id after an encoded space",
      `no%20account%20js:2:ethereum:${EVM_ADDRESS}:`,
      "no%20account%20js:2:ethereum:[redacted]:",
    ],
    [
      "an account id encoded twice",
      "accountId%253Djs%253A2%253Aaleo%253Aaleo1address%253Aaleo%253AAViewKey1secret",
      "accountId%253Djs%3A2%3Aaleo%3A[redacted]%3Aaleo%3A[redacted]",
    ],
    [
      "an extended public key after an encoded delimiter",
      `GET /sync?q=xpub%3D${FULL_LENGTH_EXTENDED_KEY}%2Fstatus`,
      "GET /sync?q=xpub%[redacted]%2Fstatus",
    ],
    [
      "a 112-character extended public key after an escaped line break",
      String.raw`{"message":"invalid key\n${FULL_LENGTH_EXTENDED_KEY}Z"}`,
      String.raw`{"message":"invalid key\[redacted]"}`,
    ],
    [
      "a 112-character extended public key after a delimiter encoded twice",
      `GET /sync?q=xpub%253D${FULL_LENGTH_EXTENDED_KEY}Z`,
      "GET /sync?q=xpub%[redacted]",
    ],
    [
      "an extended public key next to a character it cannot hold",
      `key%20${FULL_LENGTH_EXTENDED_KEY}0`,
      "key%20[redacted]0",
    ],
  ])("should redact %s", (_, text, expected) => {
    expect(scrubAccountIdentifiers(text)).toBe(expected);
  });

  it.each([
    ["a transaction hash", `rejected tx 0x${"ab12".repeat(16)}`],
    ["a signed transaction", `rejected tx 0x${"02f8b20181a0843b".repeat(20)}`],
    ["a long hexadecimal run without a zero", `rejected tx ${"12ab34cd".repeat(14)}`],
    ["a prefixed hexadecimal run without a zero", `rejected tx 0x${"12AB34CD".repeat(14)}`],
    ["a bare address", `no balance for ${EVM_ADDRESS}`],
    [
      "a Byron address of Cardano",
      "no balance for DdzFFzCqrhst6mdc3hmFeWu77FZdYNjV7tTGVtEBXQzE3iCqyZWn9SSWCBrjRbbhj94VHAyGU96khi8qGM1B29nGs1jZRZEWKg2MwbVb",
    ],
    ["an encoded URL", "GET /open?url=https%3A%2F%2Fexample.com%3A443%2Ftokens"],
    ["a stack frame", HERMES_STACK_FRAME],
  ])("should keep %s", (_, text) => {
    expect(scrubAccountIdentifiers(text)).toBe(text);
  });

  it("should change nothing in a scrubbed text", () => {
    const scrubbed = scrubAccountIdentifiers(
      `${BTC_ACCOUNT_ID} ${encodeURIComponent(BTC_ACCOUNT_ID)} ${FULL_LENGTH_EXTENDED_KEY} account:2:address:ethereum:${EVM_ADDRESS}:m/44h`,
    );
    expect(scrubAccountIdentifiers(scrubbed)).toBe(scrubbed);
  });
});
