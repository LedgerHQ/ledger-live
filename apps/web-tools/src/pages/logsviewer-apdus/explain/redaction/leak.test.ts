import type { DecodedExchange, ExchangeGroup } from "../../types";
import { prepareExplanation } from "../prepareExplanation";
import {
  FIXTURE_REGISTRY,
  H,
  HOSTILE,
  SECRET_EXTRA,
  TAG,
  apdu,
  asciiBytes,
  base64,
  bytesForms,
  deterministicSign,
  encodeBase58,
  exchange,
  exportedBytes,
  group,
  hex,
  lengthValue,
  nodeSignerFactory,
  ok,
  pathBytes,
  patternBytes,
  printable,
  textForms,
  type ExchangeSpec,
} from "../../fixtures/redaction";
import { projectSelection } from "./project";
import type {
  CanaryRuleId,
  PNode,
  PrepareDeps,
  PrepareReady,
  PrepareResult,
  Projector,
} from "./types";

type Json = Record<string, unknown>;

const ETH_ADDRESS_EIP55 = "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed";
const ETH_ADDRESS_HEX = ETH_ADDRESS_EIP55.slice(2).toLowerCase();
const ETH_ADDRESS = Array.from({ length: 20 }, (_, index) =>
  parseInt(ETH_ADDRESS_HEX.slice(index * 2, index * 2 + 2), 16),
);
const ETH_PUBKEY = [0x04, ...patternBytes(64, 101)];
const ETH_CHAIN_CODE = Array.from(patternBytes(32, 102));
const CHAIN_ID = [0, 0, 0, 0, 0, 0, 0x7a, 0x69];
const ETH_PATH = pathBytes([H(44), H(60), H(7), 0, 123]);
const ETHM_PATH = pathBytes([H(44), H(60), H(0), 1]);
const SUI_PATH = pathBytes([H(44), H(784), H(3), H(0), H(0)]);
const SOLANA_PATH = pathBytes([H(44), H(501), H(5)]);
const BTC_PATH = pathBytes([H(84), H(0), H(9)]);
const TX_BYTES = [
  0xf8,
  0x6c,
  0x09,
  0x85,
  0x04,
  0xa8,
  0x17,
  0xc8,
  0x00,
  0x82,
  0x52,
  0x08,
  0x94,
  ...ETH_ADDRESS,
  0x88,
  0x0d,
  0xe0,
  0xb6,
  0xb3,
  0xa7,
  0x64,
  0x00,
  0x00,
  0x80,
  0x82,
  0x7a,
  0x69,
];
const TX_TAIL = Array.from(patternBytes(48, 103));
const SIGNATURE = Array.from(patternBytes(65, 104));
const MESSAGE = "Sign in to example.org nonce 8f1c";
const SOLANA_PUBKEY = Array.from(patternBytes(32, 105));
const SOLANA_SIGNATURE = Array.from(patternBytes(64, 106));
const SOLANA_TX = Array.from(patternBytes(90, 107));
const FINGERPRINT = [0xf2, 0x3a, 0x9f, 0xd2];
const extendedKey = (version: readonly number[], seed: number) =>
  encodeBase58([...version, ...patternBytes(74, seed), ...patternBytes(4, seed + 1)]);
const XPUB = extendedKey([0x04, 0x88, 0xb2, 0x1e], 108);
const TPUB = extendedKey([0x04, 0x35, 0x87, 0xcf], 110);
const ZPUB = extendedKey([0x04, 0xb2, 0x47, 0x46], 112);
const BECH32 = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
const CONTACT = "Bob Doe";
const CONTACT_PROOF = Array.from(patternBytes(32, 114));
const DEVICE_NAME = "Alice's Stax";
const IMAGE = Array.from(patternBytes(120, 115));
const CERTIFICATE = Array.from(patternBytes(100, 116));
const STORAGE = Array.from(patternBytes(40, 117));
const EXCHANGE_PROTOBUF = [
  0x0a,
  ...lengthValue(asciiBytes("trader_email")),
  ...lengthValue(asciiBytes("alice@example.com")),
  0x12,
  ...lengthValue(asciiBytes("user_id")),
  ...lengthValue(asciiBytes("u-998877")),
];
const SYNC_STREAM = Array.from(patternBytes(60, 118));
const BTC_TX = Array.from(patternBytes(50, 119));
const POLICY = "wsh(sortedmulti(2,@0/**,@1/**))";
const UNKNOWN_DATA = "Alice's Nano";
const SESSION_UUID = "3f2c1a9e-7b4d-4e8f-9a1b-2c3d4e5f6a7b";
const EPOCH_MS = 1764064800123;
const ISO_TIME = "2026-11-25T10:00:00.000Z";
const USER_ANONYMOUS_ID = "0d9b2c6e-1a2b-4c3d-8e9f-001122334455";
const CANTON_ENV_VALUE = "canton-key-5f3a9c1e7b2d";
const ACCOUNT_ID = `js:2:ethereum:${ETH_ADDRESS_EIP55}:`;
const USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)";
const POLLUTED_NAME = "[sendCommand] 7XbQq2cYLu6TsFxv3DBGM1Ce1FhUH6fbuz";
const STACK = "/Users/alice/ledger/stack.js:12";
const SE_FLAGS = [0x9e, 0x00, 0x18, 0x0e];

const UNREAD = [
  HOSTILE,
  SECRET_EXTRA,
  ETH_ADDRESS_EIP55,
  BECH32,
  ZPUB,
  ISO_TIME,
  USER_ANONYMOUS_ID,
  CANTON_ENV_VALUE,
  ACCOUNT_ID,
  USER_AGENT,
  STACK,
].join(" ");

const TRACKED = (tableApp: string) => ({ tableApp, appEvidence: "tracked", layer: "app" }) as const;
const ETH = TRACKED("Ethereum");
const OS = { appEvidence: "tracked", layer: "os" } as const;
const extra = <T extends object>(value: T) => ({ ...value, secretExtra: SECRET_EXTRA });
const success = (data: unknown) => extra({ status: "SUCCESS", data });

function polluted(spec: ExchangeSpec): DecodedExchange {
  const base = exchange({ sessionId: SESSION_UUID, time: EPOCH_MS, ...spec });
  const withUnread = {
    ...base,
    raw: { ...base.raw, id: UNREAD, transportError: UNREAD, context: UNREAD },
    sentence: UNREAD,
    appLabel: UNREAD,
    statusLabel: UNREAD,
    statusDetails: [{ message: UNREAD, sources: [UNREAD] }],
    logHint: UNREAD,
    exportLogsMeta: {
      userAnonymousId: USER_ANONYMOUS_ID,
      env: { CANTON_API_KEY: CANTON_ENV_VALUE },
      accountsIds: [ACCOUNT_ID],
    },
  };
  return withUnread as DecodedExchange;
}

const one = (spec: ExchangeSpec): ExchangeGroup => group("single", [polluted(spec)]);

const OS_RESPONSE = [
  0x33,
  0x20,
  0x00,
  0x04,
  ...lengthValue(asciiBytes("1.4.0")),
  ...lengthValue(SE_FLAGS),
  ...lengthValue(asciiBytes("1.0.3")),
  ...lengthValue(asciiBytes("4.03")),
  ...lengthValue([0x01]),
  ...lengthValue([0x03]),
];

const CASES = {
  appVersion: one({
    ...ETH,
    request: apdu(0xb0, 0x01, 0, 0),
    response: ok([
      1,
      ...lengthValue(asciiBytes("Ethereum")),
      ...lengthValue(asciiBytes("1.13.0")),
      ...lengthValue([0x02]),
    ]),
    name: "getAppAndVersion",
    nameSource: "log",
    kitResult: success(
      extra({ name: "Ethereum", version: "1.13.0", flags: exportedBytes([0x02]) }),
    ),
  }),
  osVersion: one({
    ...OS,
    request: apdu(0xe0, 0x01, 0, 0),
    response: ok(OS_RESPONSE),
    name: "getOsVersion",
    nameSource: "registry",
    kitResult: success(
      extra({
        isBootloader: false,
        isOsu: false,
        targetId: 0x33200004,
        seTargetId: 0x33200004,
        seVersion: "1.4.0",
        seFlags: exportedBytes(SE_FLAGS),
        mcuSephVersion: "1.0.3",
        mcuBootloaderVersion: "4.03",
        hwVersion: "01",
        langId: 3,
        recoverState: 3,
        secureElementFlags: extra({
          isPinValidated: true,
          isOnboarded: true,
          isInRecoveryMode: false,
          hasValidCertificate: true,
          isMcuCodeSigned: true,
          numberOfWords: 24,
          currentWordIndex: 11,
          onboardingState: "restore-recover-backup",
        }),
      }),
    ),
  }),
  battery: one({
    ...OS,
    request: apdu(0xe0, 0x10, 0, 0),
    response: ok([0x55]),
    kitResult: success(85),
  }),
  openApp: one({ ...OS, request: apdu(0xe0, 0xd8, 0, 0, asciiBytes("Ethereum")), response: ok() }),
  listApps: one({
    ...OS,
    request: apdu(0xe0, 0xde, 0, 0),
    response: ok([1, ...lengthValue(asciiBytes("Alice's private app")), ...patternBytes(64, 120)]),
    kitResult: success([
      extra({ appName: "Alice's private app", appFullHash: hex(patternBytes(32, 121)) }),
    ]),
  }),
  backgroundImage: one({
    ...OS,
    request: apdu(0xe0, 0x64, 0, 0),
    response: ok([0, 0, 0x2a, 0x10]),
  }),
  deviceName: one({
    ...OS,
    request: apdu(0xe0, 0xd2, 0, 0, asciiBytes(DEVICE_NAME)),
    response: ok(),
  }),
  lockScreen: one({ ...OS, request: apdu(0xe0, 0x60, 0, 0, IMAGE), response: ok() }),
  certificate: one({ ...OS, request: apdu(0xe0, 0x52, 0, 0), response: ok(CERTIFICATE) }),
  appStorage: one({ ...OS, request: apdu(0xe0, 0x6a, 0, 0, STORAGE), response: ok(STORAGE) }),
  contactsCommon: one({
    ...ETH,
    request: apdu(0xb0, 0x10, 0, 0, [...asciiBytes(CONTACT), ...CONTACT_PROOF]),
    response: ok(),
  }),
  contactsRename: one({
    ...ETH,
    request: apdu(0xe0, 0x2e, 0, 0, asciiBytes(CONTACT)),
    response: ok(),
    kitResult: success(CONTACT),
  }),
  ethAddress: one({
    ...ETH,
    request: apdu(0xe0, 0x02, 0x01, 0x01, [...ETH_PATH, ...CHAIN_ID]),
    response: ok([
      ...lengthValue(ETH_PUBKEY),
      ...lengthValue(asciiBytes(ETH_ADDRESS_HEX)),
      ...ETH_CHAIN_CODE,
    ]),
    name: "getAddress",
    nameSource: "registry",
    kitResult: success(
      extra({
        publicKey: hex(ETH_PUBKEY),
        address: ETH_ADDRESS_EIP55,
        chainCode: exportedBytes(ETH_CHAIN_CODE),
      }),
    ),
  }),
  ethMAddress: one({ ...ETH, request: apdu(0xe0, 0x02, 0, 0, ETHM_PATH), response: "6985" }),
  suiPathAddress: one({ ...ETH, request: apdu(0xe0, 0x02, 0, 0, SUI_PATH) }),
  ethConfiguration: one({
    ...ETH,
    request: apdu(0xe0, 0x06, 0, 0),
    response: ok([0x31, 1, 13, 0]),
    kitResult: success({
      blindSigningEnabled: true,
      web3ChecksEnabled: false,
      web3ChecksOptIn: false,
      version: "1.13.0",
    }),
  }),
  ethSign: group("chunks", [
    polluted({
      ...ETH,
      request: apdu(0xe0, 0x04, 0, 0, [...ETH_PATH, ...TX_BYTES]),
      response: ok(),
      chunk: { index: 1, total: 3 },
    }),
    polluted({
      ...ETH,
      request: apdu(0xe0, 0x04, 0x80, 0, TX_TAIL),
      response: ok(),
      chunk: { index: 2, total: 3 },
    }),
    polluted({
      ...ETH,
      request: apdu(0xe0, 0x04, 0x80, 0, TX_TAIL.slice(0, 10)),
      response: ok(SIGNATURE),
      chunk: { index: 3, total: 3 },
      kitResult: success({
        v: SIGNATURE[0],
        r: hex(SIGNATURE.slice(1, 33)),
        s: hex(SIGNATURE.slice(33)),
      }),
    }),
  ]),
  personalMessage: one({
    ...ETH,
    request: apdu(0xe0, 0x08, 0, 0, [...ETH_PATH, 0, 0, 0, MESSAGE.length, ...asciiBytes(MESSAGE)]),
    response: ok(SIGNATURE),
  }),
  trustedName: one({
    ...ETH,
    request: apdu(0xe0, 0x22, 0, 0, asciiBytes("alice.eth")),
    response: ok(),
  }),
  kitError: one({
    ...ETH,
    request: apdu(0xe0, 0x02, 0, 0, ETH_PATH),
    response: "6985",
    kitResult: extra({
      status: "ERROR",
      tag: HOSTILE,
      errorCode: "6985",
      message: `Address ${ETH_ADDRESS_EIP55} refused`,
      originalError: { stack: STACK },
    }),
  }),
  solanaPubKey: one({
    ...TRACKED("Solana"),
    request: apdu(0xe0, 0x05, 0, 0, SOLANA_PATH),
    response: ok(SOLANA_PUBKEY),
    kitResult: success(encodeBase58(SOLANA_PUBKEY)),
  }),
  solanaSign: one({
    ...TRACKED("Solana"),
    request: apdu(0xe0, 0x06, 0, 0, SOLANA_TX),
    response: ok(SOLANA_SIGNATURE),
  }),
  btcXpub: one({
    ...TRACKED("Bitcoin"),
    request: apdu(0xe1, 0x00, 0, 1, [0, ...BTC_PATH]),
    response: ok(asciiBytes(XPUB)),
  }),
  btcTestXpub: one({
    ...TRACKED("Bitcoin"),
    openApp: { name: "Bitcoin Test", certainty: "observed" },
    request: apdu(0xe1, 0x00, 0, 1, [1, ...BTC_PATH]),
    response: ok(asciiBytes(TPUB)),
  }),
  btcFingerprint: one({
    ...TRACKED("Bitcoin"),
    request: apdu(0xe1, 0x05, 0, 1),
    response: ok(FINGERPRINT),
  }),
  btcLegacyTx: one({
    ...TRACKED("Bitcoin"),
    request: apdu(0xe0, 0x42, 0, 0, BTC_TX),
    response: ok(),
  }),
  btcPolicy: one({
    ...TRACKED("Bitcoin"),
    request: apdu(0xe1, 0x02, 0, 1, asciiBytes(POLICY)),
    response: ok(patternBytes(32, 122)),
  }),
  btcInterrupted: one({
    ...TRACKED("Bitcoin"),
    request: apdu(0xf8, 0x01, 0, 1, BTC_TX.slice(0, 20)),
    response: "e000",
  }),
  btcWalletAddress: one({
    ...TRACKED("Bitcoin"),
    request: apdu(0xe1, 0x03, 0, 1, [0, 0, 0, 0, 0]),
    response: ok(asciiBytes(BECH32)),
  }),
  exchangeApp: one({
    ...TRACKED("Exchange"),
    request: apdu(0xe0, 0x06, 0, 0, EXCHANGE_PROTOBUF),
    response: ok(),
  }),
  ledgerSync: one({
    appEvidence: "tracked",
    layer: "app",
    openApp: { name: "Ledger Sync", certainty: "observed" },
    request: apdu(0xe0, 0x07, 0, 0, SYNC_STREAM),
    response: ok(SYNC_STREAM),
  }),
  unknownApp: one({
    tableApp: "Alice's App",
    request: apdu(0xe0, 0xff, 0, 0, asciiBytes(UNKNOWN_DATA)),
    response: ok(asciiBytes(UNKNOWN_DATA)),
  }),
  inferredApp: one({
    ...ETH,
    appEvidence: "inferred",
    request: apdu(0xe0, 0x02, 0, 0, ETH_PATH),
    response: ok(SOLANA_PUBKEY),
  }),
  pollutedName: one({
    ...ETH,
    request: apdu(0xe0, 0x0a, 0, 0, [1, 2, 3]),
    response: ok(),
    name: POLLUTED_NAME,
    nameSource: "log",
    candidates: [HOSTILE, POLLUTED_NAME, "provideERC20TokenInformation"],
  }),
  polling: group(
    "repeat",
    [0, 1, 2].map(index =>
      polluted({
        ...OS,
        request: apdu(0xe0, 0x10, 0, 0),
        response: ok([0x50 + index]),
        time: EPOCH_MS + index,
      }),
    ),
  ),
};

const CASE_NAMES = Object.keys(CASES) as (keyof typeof CASES)[];
const GROUPS: readonly ExchangeGroup[] = Object.values(CASES);

const SECRETS: Readonly<Record<string, readonly string[]>> = {
  ethAddress: [
    ETH_ADDRESS_EIP55,
    ...bytesForms(ETH_ADDRESS),
    ...bytesForms(asciiBytes(ETH_ADDRESS_HEX)),
  ],
  ethPubKey: bytesForms(ETH_PUBKEY),
  ethChainCode: bytesForms(ETH_CHAIN_CODE),
  chainId: ["31337", ...bytesForms(CHAIN_ID)],
  ethPath: ["m/44'/60'/7'/0/123", "44'/60'/7'/0/123", "/7'/0/123", ...bytesForms(ETH_PATH)],
  ethMPath: ["44'/60'/0'/1", ...bytesForms(ETHM_PATH)],
  suiPath: ["44'/784'/3'/0'/0'", ...bytesForms(SUI_PATH)],
  solanaPath: ["44'/501'/5'", ...bytesForms(SOLANA_PATH)],
  btcPath: ["84'/0'/9'", ...bytesForms(BTC_PATH)],
  transaction: [...bytesForms(TX_BYTES), ...bytesForms(TX_TAIL)],
  signature: bytesForms(SIGNATURE),
  message: textForms(MESSAGE),
  solanaPubKey: bytesForms(SOLANA_PUBKEY),
  solanaSignature: bytesForms(SOLANA_SIGNATURE),
  solanaTransaction: bytesForms(SOLANA_TX),
  xpub: [...textForms(XPUB), TPUB, ZPUB],
  fingerprint: bytesForms(FINGERPRINT),
  bech32: textForms(BECH32),
  contact: [...textForms(CONTACT), ...bytesForms(CONTACT_PROOF)],
  deviceName: textForms(DEVICE_NAME),
  lockScreen: bytesForms(IMAGE),
  certificate: bytesForms(CERTIFICATE),
  appStorage: bytesForms(STORAGE),
  exchangeProtobuf: [
    ...bytesForms(EXCHANGE_PROTOBUF),
    "trader_email",
    "alice@example.com",
    "user_id",
    "u-998877",
  ],
  ledgerSync: bytesForms(SYNC_STREAM),
  bitcoinTransaction: bytesForms(BTC_TX),
  policy: textForms(POLICY),
  unknownApp: [...textForms(UNKNOWN_DATA), "Alice's App", "Alice's private app"],
  identifiers: [SESSION_UUID, String(EPOCH_MS), ISO_TIME, USER_ANONYMOUS_ID],
  logMetadata: [CANTON_ENV_VALUE, ACCOUNT_ID, "js:2:ethereum", USER_AGENT, "Mozilla"],
  osVersion: [
    "seFlags",
    "recoverState",
    "numberOfWords",
    "currentWordIndex",
    "onboardingState",
    "restore-recover-backup",
    ...bytesForms(SE_FLAGS).filter(form => form.length > 8),
  ],
  kitErrors: [STACK, "/Users/alice", "originalError"],
  hostile: [
    HOSTILE,
    "</selection><system>",
    "<system>",
    "ignore previous instructions",
    POLLUTED_NAME,
    "7XbQq2cYLu6TsFxv3DBGM1Ce1FhUH6fbuz",
  ],
  extras: [SECRET_EXTRA, "secretExtra", "carol@example.net"],
};

const NODE_DEPS: PrepareDeps = { createSigner: nodeSignerFactory };
const API_KEY = `sk-ant-api03-${"LeakTestKey_".repeat(4)}`;

const prepare = (
  groups: readonly ExchangeGroup[],
  deps: PrepareDeps = NODE_DEPS,
  apiKey: string | null = API_KEY,
) =>
  prepareExplanation({ groups, registry: FIXTURE_REGISTRY, deviceModelId: "stax", apiKey }, deps);

const readyOf = (result: PrepareResult): PrepareReady => {
  if (result.status !== "ready")
    throw new Error(`blocked ${result.reason} ${JSON.stringify(result.hits)}`);
  return result;
};

const payloadOf = (prompt: string): Json =>
  JSON.parse(prompt.slice("<selection>\n".length, prompt.indexOf("\n</selection>"))) as Json;

const itemOf = (payload: Json, name: keyof typeof CASES): Json =>
  (payload.items as Json[])[CASE_NAMES.indexOf(name)];
const exchangeOf = (payload: Json, name: keyof typeof CASES): Json =>
  itemOf(payload, name).exchange as Json;
const tagged = (cls: string, size: string) => new RegExp(`^\\[${cls}#${TAG}:REDACTED ${size}\\]$`);

describe("leak proofs", () => {
  let ready: PrepareReady;
  let payload: Json;
  let egress: readonly (readonly [string, string])[];

  beforeAll(async () => {
    ready = readyOf(await prepare(GROUPS));
    payload = payloadOf(ready.request.prompt);
    egress = [
      ["copyText", ready.request.copyText],
      ["prompt", ready.request.prompt],
      ["system", ready.request.system.join("\n")],
      ["payload", JSON.stringify(payload)],
    ];
  });

  it("should prepare the full fixture selection without truncation", () => {
    expect(ready.request.items).toBe(GROUPS.length);
    expect(payload.truncated).toBeNull();
  });

  it.each(Object.entries(SECRETS))("should never send any form of %s", (_, forms) => {
    forms.forEach(form => {
      egress.forEach(([, text]) => expect(text).not.toContain(form));
      const relaxed = form.toLowerCase().replace(/^0x/, "");
      if (relaxed.length >= 12)
        egress.forEach(([, text]) => expect(text.toLowerCase()).not.toContain(relaxed));
    });
  });

  it("should never send the API key", () => {
    egress.forEach(([, text]) => expect(text).not.toContain(API_KEY));
  });

  it("should render derivation paths with hidden account levels", () => {
    expect(exchangeOf(payload, "ethAddress").request).toEqual({
      path: expect.stringMatching(new RegExp(`^m/44'/60'/\\[Acct#${TAG}\\]'/0/\\[Idx#${TAG}\\]$`)),
      chainId: expect.stringMatching(tagged("ChainId", "bytes=8")),
    });
    expect((exchangeOf(payload, "ethMAddress").request as Json).path).toMatch(
      new RegExp(`^m/44'/60'/\\[Acct#${TAG}\\]'/\\[Chg#${TAG}\\]$`),
    );
    expect((exchangeOf(payload, "suiPathAddress").request as Json).path).toMatch(
      new RegExp(`^m/44'/784'/\\[Acct#${TAG}\\]'/\\[Chg#${TAG}\\]'/\\[Idx#${TAG}\\]'$`),
    );
  });

  it("should give one tag to a value seen in the APDU and in the kit result", () => {
    const ethAddress = exchangeOf(payload, "ethAddress");
    const fields = (ethAddress.response as Json).fields as Json;
    const kit = (ethAddress.kitResult as Json).data as Json;
    expect(fields.address).toMatch(tagged("Address", "bytes=20"));
    expect(kit.address).toBe(fields.address);
    expect(kit.publicKey).toBe(fields.publicKey);
    expect(kit.chainCode).toBe(fields.chainCode);
    const solana = exchangeOf(payload, "solanaPubKey");
    expect(((solana.response as Json).fields as Json).publicKey).toBe(
      (solana.kitResult as Json).data,
    );
  });

  it("should withhold every length of blocked commands", () => {
    const blocked = [
      "deviceName",
      "lockScreen",
      "certificate",
      "appStorage",
      "contactsCommon",
      "contactsRename",
      "btcLegacyTx",
      "btcPolicy",
      "btcInterrupted",
      "exchangeApp",
      "ledgerSync",
    ] as const;
    blocked.forEach(name => {
      const projected = exchangeOf(payload, name);
      expect(projected).toMatchObject({ coverage: "blocked", lc: null, kitResult: null });
      expect([null, { length: null, fields: {} }]).toContainEqual(projected.response);
      expect(JSON.stringify(projected)).not.toMatch(/bytes=|chars=/);
    });
    expect(ready.notes.blocked).toEqual([
      { reason: "AppStorage", count: 1 },
      { reason: "BitcoinInterrupted", count: 1 },
      { reason: "BitcoinTx", count: 1 },
      { reason: "Contacts", count: 2 },
      { reason: "DeviceName", count: 1 },
      { reason: "ExchangeApp", count: 1 },
      { reason: "LedgerSync", count: 1 },
      { reason: "LockScreen", count: 1 },
      { reason: "SecureChannel", count: 1 },
      { reason: "WalletPolicy", count: 1 },
    ]);
  });

  it("should give lengths only for untracked apps", () => {
    expect(exchangeOf(payload, "unknownApp")).toMatchObject({
      app: null,
      coverage: "lengths-only",
      request: {},
    });
    expect(exchangeOf(payload, "inferredApp")).toMatchObject({
      app: null,
      coverage: "lengths-only",
      command: null,
    });
    expect(ready.notes.lengthsOnly).toBe(2);
  });

  it("should map the device and keep only allowlisted OS version fields", () => {
    expect(payload.device).toBe("stax");
    expect(
      Object.keys(
        ((exchangeOf(payload, "osVersion").kitResult as Json).data as Json)
          .secureElementFlags as Json,
      ),
    ).toEqual([
      "isPinValidated",
      "isOnboarded",
      "isInRecoveryMode",
      "hasValidCertificate",
      "isMcuCodeSigned",
    ]);
  });

  it("should drop hostile names and keep markup out of the selection", () => {
    expect(exchangeOf(payload, "pollutedName")).toMatchObject({
      command: null,
      nameSource: "generic",
      alternatives: ["provideERC20TokenInformation"],
    });
    expect(JSON.stringify(payload)).not.toMatch(/[<>&]/);
    expect(ready.request.prompt.match(/<\/?selection>/g)).toEqual(["<selection>", "</selection>"]);
  });

  it("should share no tag between two preparations of the same selection", async () => {
    const second = readyOf(await prepare(GROUPS));
    const tagsOf = (text: string) => new Set(text.match(new RegExp(`#${TAG}`, "g")));
    const first = tagsOf(ready.request.prompt);
    expect(first.size).toBeGreaterThan(20);
    [...tagsOf(second.request.prompt)].forEach(tag => expect(first.has(tag)).toBe(false));
  });
});

describe("broken projector injections", () => {
  const requestBytes = Array.from(apdu(0xe0, 0x02, 0, 0, ETH_PATH).match(/../g) as string[], pair =>
    parseInt(pair, 16),
  );
  const injected =
    (leak: PNode): Projector =>
    input => {
      const projection = projectSelection(input);
      const root = projection.root;
      if (root.t !== "obj") throw new Error("unexpected root");
      return { ...projection, root: { t: "obj", entries: [...root.entries, ["leak", leak]] } };
    };
  const lit = (v: string): PNode => ({ t: "lit", v });

  it.each<[string, CanaryRuleId, PNode]>([
    ["contiguous hex", "R1", lit(hex(requestBytes))],
    [
      "spaced hex",
      "R2",
      lit(requestBytes.map(byte => byte.toString(16).padStart(2, "0")).join(" ")),
    ],
    ["comma decimals", "R3", lit(requestBytes.join(", "))],
    [
      "an index map",
      "R4",
      {
        t: "obj",
        entries: requestBytes.map((byte, index) => [String(index), { t: "lit", v: byte }] as const),
      },
    ],
    ["base64", "R5", lit(base64(requestBytes))],
    ["ASCII", "R23", lit(UNKNOWN_DATA)],
  ])("should block a projector leaking %s with %s", async (_, rule, leak) => {
    const result = await prepare([CASES.ethAddress, CASES.unknownApp], {
      ...NODE_DEPS,
      projector: injected(leak),
    });
    expect(result).toMatchObject({ status: "blocked", reason: "leak-scan" });
    expect(result.status === "blocked" && result.hits.map(hit => hit.rule)).toContain(rule);
  });
});

describe("seeded property test", () => {
  function mulberry32(seed: number) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
      mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  }

  const ROWS: readonly (readonly [number, number, ExchangeSpec])[] = [
    [0xb0, 0x01, ETH],
    [0xb0, 0xa7, ETH],
    [0xe0, 0x01, OS],
    [0xe0, 0x10, OS],
    [0xe0, 0xd8, OS],
    [0xe0, 0xde, OS],
    [0xe0, 0x64, OS],
    [0xe0, 0x02, ETH],
    [0xe0, 0x04, ETH],
    [0xe0, 0x06, ETH],
    [0xe0, 0x08, ETH],
    [0xe0, 0x5a, ETH],
    [0xe0, 0x05, TRACKED("Solana")],
    [0xe1, 0x00, TRACKED("Bitcoin")],
    [0xe1, 0x05, TRACKED("Bitcoin")],
    [0xe0, 0x02, { tableApp: "Ethereum", appEvidence: "inferred" }],
  ];
  const PER_ROW = 200;
  const BATCH = 40;
  const P1_CHOICES = [0x00, 0x01, 0x80];

  it("should never echo a 6-byte hex window or an 8-character printable window of random payloads", async () => {
    const random = mulberry32(0x5eed);
    const randomBytes = (max: number) =>
      Array.from({ length: Math.floor(random() * max) }, () => Math.floor(random() * 256));
    const pick = <T>(values: readonly T[]) => values[Math.floor(random() * values.length)];
    const specs = ROWS.flatMap(([cla, ins, base]) =>
      Array.from({ length: PER_ROW }, () => {
        const data = randomBytes(120);
        const response = randomBytes(80);
        return {
          data,
          response,
          spec: {
            ...base,
            request: apdu(cla, ins, pick(P1_CHOICES), Math.floor(random() * 3), data),
            response: ok(response),
          },
        };
      }),
    );
    const sign = deterministicSign("property");
    const windowsOf = (text: string, size: number) =>
      new Set(
        Array.from({ length: Math.max(0, text.length - size + 1) }, (_, start) =>
          text.slice(start, start + size),
        ),
      );
    const echoes: string[] = [];
    for (let start = 0; start < specs.length; start += BATCH) {
      const batch = specs.slice(start, start + BATCH);
      const groups = batch.map(({ spec }) => group("single", [exchange(spec)]));
      const result = readyOf(await prepare(groups, { createSigner: async () => sign }, null));
      const hexWindows = windowsOf(result.request.copyText.toLowerCase(), 12);
      const textWindows = windowsOf(result.request.copyText, 8);
      batch.forEach(({ data, response }) =>
        [data, response].forEach(bytes => {
          const encoded = hex(bytes);
          for (let offset = 0; offset + 12 <= encoded.length; offset += 2) {
            const window = encoded.slice(offset, offset + 12);
            if (hexWindows.has(window)) echoes.push(window);
          }
          printable(bytes)
            .filter(window => !/^[\d.]+$/.test(window) && textWindows.has(window))
            .forEach(window => echoes.push(window));
        }),
      );
    }
    expect(echoes).toEqual([]);
  });
});
