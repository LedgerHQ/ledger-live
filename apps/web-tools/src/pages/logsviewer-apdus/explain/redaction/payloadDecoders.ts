import { canonicalBytes, canonicaliseString } from "./canonical";
import { parsePath, renderPath } from "./derivationPath";
import { asciiOf, byteToHex, isPrintableAscii, readUintBE, toHex } from "./hex";
import type { Fields, LiteralValue, PNode, PlaceholderClass } from "./types";
import { isPromptSafeLiteral, isVersion } from "./validators";
import type { Vocabulary } from "./vocabulary";

export type DecodeContext = Readonly<{
  p1: number;
  p2: number;
  data: Uint8Array;
  vocab: Vocabulary;
}>;

export type SideDecoder = (context: DecodeContext) => Fields | null;

const APP_AND_VERSION_FORMAT = 0x01;
const MAX_APP_FLAGS_BYTES = 4;
const MAX_BATTERY_BYTES = 4;
const CHAIN_ID_BYTES = 8;
const ETH_ADDRESS_HEX_CHARS = 40;
const CHAIN_CODE_BYTES = 32;
const SIGNATURE_BYTES = 65;
const MESSAGE_LENGTH_BYTES = 4;
const ED25519_PUBKEY_BYTES = 32;
const FINGERPRINT_BYTES = 4;
const FIRST_CHUNK = 0x00;
const NEXT_CHUNK = 0x80;
const ETH_HEX_ADDRESS = /^[0-9a-fA-F]{40}$/;

const BATTERY_STATUS_TYPES: ReadonlyMap<number, string> = new Map([
  [0x00, "percentage"],
  [0x01, "voltage"],
  [0x02, "temperature"],
  [0x03, "current"],
  [0x04, "flags"],
]);

export const lit = (value: LiteralValue): PNode => ({ t: "lit", v: value });

export const secretBytes = (cls: PlaceholderClass, bytes: Uint8Array): PNode => ({
  t: "secret",
  cls,
  value: canonicalBytes(bytes),
});

export const secretString = (cls: PlaceholderClass, text: string): PNode => ({
  t: "secret",
  cls,
  value: canonicaliseString(text),
});

export const appNameNode = (name: string, vocab: Vocabulary): PNode =>
  vocab.appNames.has(name) && isPromptSafeLiteral(name) ? lit(name) : secretString("AppName", name);

export const versionNode = (version: string): PNode =>
  isVersion(version)
    ? { t: "lit", v: version, declassified: true }
    : secretString("Version", version);

type LengthValue = Readonly<{ value: Uint8Array; end: number }>;

function readLengthValue(data: Uint8Array, offset: number): LengthValue | null {
  if (offset >= data.length) return null;
  const end = offset + 1 + data[offset];
  return end > data.length ? null : { value: data.subarray(offset + 1, end), end };
}

export const noData: SideDecoder = ({ data }) => (data.length === 0 ? [] : null);

export const lengthOnly: SideDecoder = () => [];

export const appAndVersionResponse: SideDecoder = ({ data, vocab }) => {
  if (data[0] !== APP_AND_VERSION_FORMAT) return null;
  const name = readLengthValue(data, 1);
  const version = name && readLengthValue(data, name.end);
  if (!name || !version) return null;
  const flags = version.end < data.length ? readLengthValue(data, version.end) : null;
  const end = flags ? flags.end : version.end;
  const flagsFit = !flags || flags.value.length <= MAX_APP_FLAGS_BYTES;
  const textual = isPrintableAscii(name.value) && isPrintableAscii(version.value);
  if (end !== data.length || !flagsFit || !textual) return null;
  return [
    ["appName", appNameNode(asciiOf(name.value), vocab)],
    ["appVersion", versionNode(asciiOf(version.value))],
    ["appFlags", lit(flags ? toHex(flags.value).toUpperCase() : null)],
  ];
};

export const openAppRequest: SideDecoder = ({ data, vocab }) => {
  if (data.length === 0) return [];
  if (!isPrintableAscii(data)) return null;
  return [["appName", appNameNode(asciiOf(data), vocab)]];
};

export const batteryRequest: SideDecoder = ({ p2, data }) => {
  const statusType = BATTERY_STATUS_TYPES.get(p2);
  if (data.length > 0 || statusType === undefined) return null;
  return [["statusType", lit(statusType)]];
};

export const batteryResponse: SideDecoder = ({ data }) =>
  data.length > MAX_BATTERY_BYTES ? null : [["value", lit(readUintBE(data, 0, data.length))]];

export const ethGetAddressRequest: SideDecoder = ({ p1, p2, data }) => {
  const path = p1 > 1 || p2 > 1 ? null : parsePath(data, 0);
  if (!path) return null;
  const expectedEnd = path.end + (p1 === 1 ? CHAIN_ID_BYTES : 0);
  if (expectedEnd !== data.length) return null;
  const pathField = ["path", renderPath(path.levels)] as const;
  return p1 === 1
    ? [pathField, ["chainId", secretBytes("ChainId", data.subarray(path.end))]]
    : [pathField];
};

export const ethGetAddressResponse: SideDecoder = ({ p2, data }) => {
  const publicKey = p2 > 1 || data[0] === 0 ? null : readLengthValue(data, 0);
  const address = publicKey && readLengthValue(data, publicKey.end);
  if (!publicKey || !address) return null;
  const chainCodeBytes = p2 === 1 ? CHAIN_CODE_BYTES : 0;
  const addressText = asciiOf(address.value);
  const layoutFits =
    address.value.length === ETH_ADDRESS_HEX_CHARS && address.end + chainCodeBytes === data.length;
  if (!layoutFits || !ETH_HEX_ADDRESS.test(addressText)) return null;
  return [
    ["publicKey", secretBytes("PubKey", publicKey.value)],
    ["address", secretString("Address", addressText)],
    ["chainCode", p2 === 1 ? secretBytes("ChainCode", data.subarray(address.end)) : lit(null)],
  ];
};

export const ethAppConfigurationResponse: SideDecoder = ({ data }) =>
  data.length === 4
    ? [
        ["flags", lit(byteToHex(data[0]))],
        ["version", versionNode(`${data[1]}.${data[2]}.${data[3]}`)],
      ]
    : null;

const isChunkMarker = (p1: number): boolean => p1 === FIRST_CHUNK || p1 === NEXT_CHUNK;

export const ethSignTransactionRequest: SideDecoder = ({ p1, p2, data }) => {
  if (data.length === 0) return [];
  if (p2 > 1 || !isChunkMarker(p1)) return null;
  if (p1 === NEXT_CHUNK) return [["txData", secretBytes("TxData", data)]];
  const path = parsePath(data, 0);
  if (!path) return null;
  const transaction = data.subarray(path.end);
  return [
    ["path", renderPath(path.levels)],
    ["txData", transaction.length > 0 ? secretBytes("TxData", transaction) : lit(null)],
  ];
};

export const ethPersonalMessageRequest: SideDecoder = ({ p1, p2, data }) => {
  if (data.length === 0) return [];
  if (p2 !== 0 || !isChunkMarker(p1)) return null;
  if (p1 === NEXT_CHUNK) return [["message", secretBytes("Message", data)]];
  const path = parsePath(data, 0);
  if (!path || path.end + MESSAGE_LENGTH_BYTES > data.length) return null;
  const message = data.subarray(path.end + MESSAGE_LENGTH_BYTES);
  return [
    ["path", renderPath(path.levels)],
    ["messageLength", lit(readUintBE(data, path.end, MESSAGE_LENGTH_BYTES))],
    ["message", message.length > 0 ? secretBytes("Message", message) : lit(null)],
  ];
};

export const signatureResponse: SideDecoder = ({ data }) =>
  data.length === SIGNATURE_BYTES ? [["signature", secretBytes("Signature", data)]] : null;

export const solanaPubKeyRequest: SideDecoder = ({ p1, p2, data }) => {
  const path = p1 > 1 || p2 !== 0 ? null : parsePath(data, 0);
  return path && path.end === data.length ? [["path", renderPath(path.levels)]] : null;
};

export const solanaPubKeyResponse: SideDecoder = ({ data }) =>
  data.length === ED25519_PUBKEY_BYTES ? [["publicKey", secretBytes("PubKey", data)]] : null;

export const btcExtendedPubkeyRequest: SideDecoder = ({ data }) => {
  const display = data[0];
  const path = display === 0 || display === 1 ? parsePath(data, 1) : null;
  if (!path || path.end !== data.length) return null;
  return [
    ["display", lit(display === 1)],
    ["path", renderPath(path.levels)],
  ];
};

export const btcExtendedPubkeyResponse: SideDecoder = ({ data }) =>
  isPrintableAscii(data) ? [["xpub", secretString("Xpub", asciiOf(data))]] : null;

export const fingerprintResponse: SideDecoder = ({ data }) =>
  data.length === FINGERPRINT_BYTES ? [["fingerprint", secretBytes("Fingerprint", data)]] : null;
