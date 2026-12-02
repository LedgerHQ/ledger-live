import {
  FIXTURE_REGISTRY,
  H,
  asciiBytes,
  describeFields,
  describeNode,
  hex,
  lengthValue,
  pathBytes,
  patternBytes,
} from "../../fixtures/redaction";
import {
  appAndVersionResponse,
  appNameNode,
  batteryRequest,
  batteryResponse,
  btcExtendedPubkeyRequest,
  btcExtendedPubkeyResponse,
  ethAppConfigurationResponse,
  ethGetAddressRequest,
  ethGetAddressResponse,
  ethPersonalMessageRequest,
  ethSignTransactionRequest,
  fingerprintResponse,
  lengthOnly,
  noData,
  openAppRequest,
  signatureResponse,
  solanaPubKeyRequest,
  solanaPubKeyResponse,
  versionNode,
  type DecodeContext,
  type SideDecoder,
} from "./payloadDecoders";
import { getVocabulary } from "./vocabulary";

const vocab = getVocabulary(FIXTURE_REGISTRY);

const run = (decoder: SideDecoder, data: readonly number[] | Uint8Array, p1 = 0, p2 = 0) => {
  const context: DecodeContext = { p1, p2, data: Uint8Array.from(data), vocab };
  return describeFields(decoder(context));
};

const ETH_PATH = pathBytes([H(44), H(60), H(7), 0, 123]);
const ETH_PATH_TEXT = "44'/60'/{Acct=7}'/0/{Idx=123}";
const PUBKEY = patternBytes(65, 1);
const ADDRESS = "5aaeb6053f3e94c9b9a09f33669435e7ef1beaed";
const CHAIN_CODE = patternBytes(32, 2);

describe("value nodes", () => {
  it("should keep registry app names and dashboard names literal", () => {
    expect(describeNode(appNameNode("Ethereum", vocab))).toBe("Ethereum");
    expect(describeNode(appNameNode("BOLOS", vocab))).toBe("BOLOS");
  });

  it("should hide other app names", () => {
    expect(describeNode(appNameNode("Alice's App", vocab))).toBe("{AppName:text:Alice's App}");
  });

  it("should declassify valid versions and hide the rest", () => {
    expect(versionNode("1.13.0")).toEqual({ t: "lit", v: "1.13.0", declassified: true });
    expect(describeNode(versionNode("1.2.0-osu"))).toBe("{Version:text:1.2.0-osu}");
  });
});

describe("generic decoders", () => {
  it("should accept no data or nothing", () => {
    expect(run(noData, [])).toEqual({});
    expect(run(noData, [1])).toBeNull();
    expect(run(lengthOnly, [1, 2, 3])).toEqual({});
  });
});

describe("appAndVersionResponse", () => {
  const response = (name: string, version: string, flags?: number[]) => [
    1,
    ...lengthValue(asciiBytes(name)),
    ...lengthValue(asciiBytes(version)),
    ...(flags ? lengthValue(flags) : []),
  ];

  it("should decode the app name, version and flags", () => {
    expect(run(appAndVersionResponse, response("Ethereum", "1.13.0", [0x02]))).toEqual({
      appName: "Ethereum",
      appVersion: "1.13.0",
      appFlags: "02",
    });
  });

  it("should give null flags when the response has none", () => {
    expect(run(appAndVersionResponse, response("BOLOS", "2.4"))).toEqual({
      appName: "BOLOS",
      appVersion: "2.4",
      appFlags: null,
    });
  });

  it("should hide unknown app names and invalid versions", () => {
    expect(run(appAndVersionResponse, response("Secret App", "1.2.3-rc"))).toEqual({
      appName: "{AppName:text:Secret App}",
      appVersion: "{Version:text:1.2.3-rc}",
      appFlags: null,
    });
  });

  it.each([
    ["a wrong format byte", [2, ...response("Ethereum", "1.0").slice(1)]],
    ["a truncated name", [1, 9, 0x41]],
    ["a missing version", [1, ...lengthValue(asciiBytes("Ethereum"))]],
    ["flags longer than 4 bytes", response("Ethereum", "1.0", [1, 2, 3, 4, 5])],
    ["a truncated flags field", [...response("Ethereum", "1.0"), 4, 1]],
    ["a leftover byte", [...response("Ethereum", "1.0", [1]), 0]],
    ["a non-printable name", [1, 2, 0x41, 0x00, ...lengthValue(asciiBytes("1.0"))]],
    ["a non-printable version", [1, ...lengthValue(asciiBytes("Ethereum")), 1, 0x00]],
  ])("should give up on %s", (_, data) => {
    expect(run(appAndVersionResponse, data)).toBeNull();
  });
});

describe("dashboard decoders", () => {
  it("should decode a printable openApp name", () => {
    expect(run(openAppRequest, asciiBytes("Ethereum"))).toEqual({ appName: "Ethereum" });
    expect(run(openAppRequest, asciiBytes("Litecoin"))).toEqual({
      appName: "{AppName:text:Litecoin}",
    });
    expect(run(openAppRequest, [])).toEqual({});
    expect(run(openAppRequest, [0x45, 0x00])).toBeNull();
  });

  it.each([
    [0, "percentage"],
    [1, "voltage"],
    [2, "temperature"],
    [3, "current"],
    [4, "flags"],
  ])("should name battery status type %i", (p2, statusType) => {
    expect(run(batteryRequest, [], 0, p2)).toEqual({ statusType });
  });

  it("should give up on an unknown battery type or request data", () => {
    expect(run(batteryRequest, [], 0, 5)).toBeNull();
    expect(run(batteryRequest, [1], 0, 0)).toBeNull();
  });

  it("should read a battery value of up to 4 bytes", () => {
    expect(run(batteryResponse, [0x55])).toEqual({ value: 0x55 });
    expect(run(batteryResponse, [0, 0, 1, 0])).toEqual({ value: 256 });
    expect(run(batteryResponse, [0, 0, 0, 0, 1])).toBeNull();
  });
});

describe("Ethereum decoders", () => {
  it("should decode a getAddress path", () => {
    expect(run(ethGetAddressRequest, ETH_PATH)).toEqual({ path: ETH_PATH_TEXT });
  });

  it("should hide the chain id sent with a display request", () => {
    const chainId = [0, 0, 0, 0, 0, 0, 0x7a, 0x69];
    expect(run(ethGetAddressRequest, [...ETH_PATH, ...chainId], 1)).toEqual({
      path: ETH_PATH_TEXT,
      chainId: "{ChainId:bytes:0x0000000000007a69}",
    });
  });

  it.each([
    ["a P1 above 1", ETH_PATH, 2, 0],
    ["a P2 above 1", ETH_PATH, 0, 2],
    ["a missing chain id", ETH_PATH, 1, 0],
    ["a leftover byte", [...ETH_PATH, 0], 0, 0],
    ["a broken path", [9, 0, 0], 0, 0],
  ])("should give up on a getAddress request with %s", (_, data, p1, p2) => {
    expect(run(ethGetAddressRequest, data, p1, p2)).toBeNull();
  });

  const addressResponse = (chainCode: Uint8Array | null) => [
    ...lengthValue(Array.from(PUBKEY)),
    ...lengthValue(asciiBytes(ADDRESS)),
    ...(chainCode ? Array.from(chainCode) : []),
  ];

  it("should hide the public key, address and chain code", () => {
    expect(run(ethGetAddressResponse, addressResponse(CHAIN_CODE), 0, 1)).toEqual({
      publicKey: `{PubKey:bytes:0x${hex(PUBKEY)}}`,
      address: `{Address:bytes:0x${ADDRESS}}`,
      chainCode: `{ChainCode:bytes:0x${hex(CHAIN_CODE)}}`,
    });
    expect(run(ethGetAddressResponse, addressResponse(null), 0, 0)).toMatchObject({
      chainCode: null,
    });
  });

  it.each([
    ["a P2 above 1", addressResponse(null), 2],
    ["an empty public key", [0, ...lengthValue(asciiBytes(ADDRESS))], 0],
    ["a truncated public key", [65, 1, 2], 0],
    ["a missing address", lengthValue(Array.from(PUBKEY)), 0],
    [
      "a short address",
      [...lengthValue(Array.from(PUBKEY)), ...lengthValue(asciiBytes("abcd"))],
      0,
    ],
    ["a missing chain code", addressResponse(null), 1],
    [
      "a non-hex address",
      [...lengthValue(Array.from(PUBKEY)), ...lengthValue(asciiBytes(`z${ADDRESS.slice(1)}`))],
      0,
    ],
  ])("should give up on a getAddress response with %s", (_, data, p2) => {
    expect(run(ethGetAddressResponse, data, 0, p2)).toBeNull();
  });

  it("should decode the app configuration flags and version", () => {
    expect(run(ethAppConfigurationResponse, [0x31, 1, 13, 0])).toEqual({
      flags: "31",
      version: "1.13.0",
    });
    expect(run(ethAppConfigurationResponse, [0x31, 1, 13])).toBeNull();
  });

  it("should decode a first transaction chunk as a path and hidden data", () => {
    const tx = patternBytes(40, 5);
    expect(run(ethSignTransactionRequest, [...ETH_PATH, ...tx], 0, 0)).toEqual({
      path: ETH_PATH_TEXT,
      txData: `{TxData:bytes:0x${hex(tx)}}`,
    });
    expect(run(ethSignTransactionRequest, ETH_PATH, 0, 1)).toEqual({
      path: ETH_PATH_TEXT,
      txData: null,
    });
  });

  it("should hide later transaction chunks and accept an empty start", () => {
    expect(run(ethSignTransactionRequest, [1, 2], 0x80, 0)).toEqual({
      txData: "{TxData:bytes:0x0102}",
    });
    expect(run(ethSignTransactionRequest, [], 0, 2)).toEqual({});
  });

  it.each([
    ["a P2 above 1", ETH_PATH, 0, 2],
    ["an unknown P1", ETH_PATH, 1, 0],
    ["a broken path", [11, 1], 0, 0],
  ])("should give up on a transaction chunk with %s", (_, data, p1, p2) => {
    expect(run(ethSignTransactionRequest, data, p1, p2)).toBeNull();
  });

  it("should decode a first message chunk", () => {
    const message = asciiBytes("Sign in");
    expect(run(ethPersonalMessageRequest, [...ETH_PATH, 0, 0, 0, 7, ...message])).toEqual({
      path: ETH_PATH_TEXT,
      messageLength: 7,
      message: "{Message:bytes:0x5369676e20696e}",
    });
    expect(run(ethPersonalMessageRequest, [...ETH_PATH, 0, 0, 0, 0])).toEqual({
      path: ETH_PATH_TEXT,
      messageLength: 0,
      message: null,
    });
  });

  it("should hide later message chunks and accept no data", () => {
    expect(run(ethPersonalMessageRequest, [1], 0x80)).toEqual({ message: "{Message:bytes:0x01}" });
    expect(run(ethPersonalMessageRequest, [])).toEqual({});
  });

  it.each([
    ["a P2 other than 0", ETH_PATH, 0, 1],
    ["an unknown P1", ETH_PATH, 1, 0],
    ["a missing length", ETH_PATH, 0, 0],
    ["a broken path", [12], 0, 0],
  ])("should give up on a message chunk with %s", (_, data, p1, p2) => {
    expect(run(ethPersonalMessageRequest, data, p1, p2)).toBeNull();
  });

  it("should hide a 65-byte signature only", () => {
    const signature = patternBytes(65, 9);
    expect(run(signatureResponse, signature)).toEqual({
      signature: `{Signature:bytes:0x${hex(signature)}}`,
    });
    expect(run(signatureResponse, [1])).toBeNull();
  });
});

describe("Solana decoders", () => {
  const path = pathBytes([H(44), H(501), H(3)]);

  it("should decode the exact path", () => {
    expect(run(solanaPubKeyRequest, path, 1)).toEqual({ path: "44'/501'/{Acct=3}'" });
  });

  it.each([
    ["a P1 above 1", path, 2, 0],
    ["a P2 other than 0", path, 0, 1],
    ["a leftover byte", [...path, 1], 0, 0],
    ["a broken path", [0], 0, 0],
  ])("should give up on %s", (_, data, p1, p2) => {
    expect(run(solanaPubKeyRequest, data, p1, p2)).toBeNull();
  });

  it("should hide a 32-byte public key only", () => {
    const key = patternBytes(32, 4);
    expect(run(solanaPubKeyResponse, key)).toEqual({ publicKey: `{PubKey:bytes:0x${hex(key)}}` });
    expect(run(solanaPubKeyResponse, [1, 2])).toBeNull();
  });
});

describe("Bitcoin decoders", () => {
  const path = pathBytes([H(84), H(0), H(2)]);

  it("should decode the display flag and path", () => {
    expect(run(btcExtendedPubkeyRequest, [1, ...path])).toEqual({
      display: true,
      path: "84'/0'/{Acct=2}'",
    });
    expect(run(btcExtendedPubkeyRequest, [0, ...path])).toMatchObject({ display: false });
  });

  it.each([
    ["an unknown display byte", [2, ...path]],
    ["a leftover byte", [0, ...path, 1]],
    ["a broken path", [0, 3]],
    ["no data", []],
  ])("should give up on %s", (_, data) => {
    expect(run(btcExtendedPubkeyRequest, data)).toBeNull();
  });

  it("should hide a printable extended key", () => {
    expect(run(btcExtendedPubkeyResponse, asciiBytes("xpubshort"))).toEqual({
      xpub: "{Xpub:text:xpubshort}",
    });
    expect(run(btcExtendedPubkeyResponse, [0x78, 0x00])).toBeNull();
  });

  it("should hide a 4-byte fingerprint only", () => {
    expect(run(fingerprintResponse, [1, 2, 3, 4])).toEqual({
      fingerprint: "{Fingerprint:bytes:0x01020304}",
    });
    expect(run(fingerprintResponse, [1, 2, 3])).toBeNull();
  });
});
