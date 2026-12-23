import { scrubText } from "./text";

const EXTENDED_PUBLIC_KEY = "xpub6TestExtendedPublicKeyForUnitTests0123456789";
const EVM_ADDRESS = `0x${"a1b2".repeat(10)}`;
const URL_SAFE_TON_ADDRESS = `UQ${"Ab3Cd4Ef".repeat(4)}-Gh5_Ij6`;
const BTC_ACCOUNT_ID = `js:2:bitcoin:${EXTENDED_PUBLIC_KEY}:native_segwit`;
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
