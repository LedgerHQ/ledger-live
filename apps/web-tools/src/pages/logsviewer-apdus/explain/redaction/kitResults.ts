import { z } from "zod";
import { canonicalise } from "./canonical";
import { appNameNode, lit, secretString, versionNode } from "./payloadDecoders";
import type { Canonical, Fields, PNode, PlaceholderClass } from "./types";
import {
  byteIntLeaf,
  flagLeaf,
  isErrorCode,
  isHwVersion,
  optionalUint32Leaf,
  textLeaf,
  uint32Leaf,
} from "./validators";
import type { Vocabulary } from "./vocabulary";

export type KitSchemaId =
  | "appAndVersion"
  | "void"
  | "osVersion"
  | "battery"
  | "listApps"
  | "ethAddress"
  | "ethAppConfiguration"
  | "signature"
  | "solanaPubKey";

type KitProjector = (data: unknown, vocab: Vocabulary) => PNode | null;

const NULL_NODE = lit(null);
const CHARGING_MODES: readonly string[] = ["none", "usb", "qi"];
const BATTERY_MIN = -128;
const BATTERY_MAX = 0xffff;
const MAX_LISTED_APPS = 1000;

const obj = (entries: Fields): PNode => ({ t: "obj", entries });

const secretOf = (cls: PlaceholderClass, value: Canonical): PNode => ({ t: "secret", cls, value });

const errorEnvelope = z.object({
  status: z.literal("ERROR"),
  errorCode: z.string().optional(),
});

const successEnvelope = z.object({
  status: z.literal("SUCCESS"),
  data: z.unknown().optional(),
});

const appAndVersionSchema = z.object({ name: textLeaf, version: textLeaf });

const voidSchema = z.union([z.null(), z.undefined()]);

const osVersionSchema = z.object({
  isBootloader: flagLeaf,
  isOsu: flagLeaf,
  targetId: uint32Leaf,
  seTargetId: optionalUint32Leaf,
  mcuTargetId: optionalUint32Leaf,
  seVersion: textLeaf,
  mcuSephVersion: textLeaf,
  mcuBootloaderVersion: textLeaf,
  hwVersion: textLeaf,
  langId: byteIntLeaf.nullish(),
  secureElementFlags: z.object({
    isPinValidated: flagLeaf,
    isOnboarded: flagLeaf,
    isInRecoveryMode: flagLeaf,
    hasValidCertificate: flagLeaf,
    isMcuCodeSigned: flagLeaf,
  }),
});

const batterySchema = z.union([
  z.number().int().min(BATTERY_MIN).max(BATTERY_MAX),
  z.object({
    charging: z.union([z.literal(0), z.literal(1), z.literal(2)]),
    issueCharging: flagLeaf,
    issueTemperature: flagLeaf,
    issueBattery: flagLeaf,
  }),
]);

const listAppsSchema = z.array(z.unknown()).max(MAX_LISTED_APPS);

const ethAddressSchema = z.object({
  publicKey: z.unknown(),
  address: z.unknown(),
  chainCode: z.unknown().optional(),
});

const ethAppConfigurationSchema = z.object({
  blindSigningEnabled: flagLeaf,
  web3ChecksEnabled: flagLeaf,
  web3ChecksOptIn: flagLeaf,
  version: textLeaf,
});

const signatureSchema = z.object({ r: z.string(), s: z.string() });

const optionalVersionNode = (version: string): PNode =>
  version === "" ? NULL_NODE : versionNode(version);

const hwVersionNode = (hwVersion: string): PNode =>
  isHwVersion(hwVersion) ? lit(hwVersion.toUpperCase()) : secretString("Version", hwVersion);

const isMissing = (value: unknown): boolean => value === null || value === undefined;

const KIT_PROJECTORS: Readonly<Record<KitSchemaId, KitProjector>> = {
  appAndVersion: (data, vocab) => {
    const parsed = appAndVersionSchema.safeParse(data);
    if (!parsed.success) return null;
    return obj([
      ["name", appNameNode(parsed.data.name, vocab)],
      ["version", versionNode(parsed.data.version)],
    ]);
  },
  void: data => (voidSchema.safeParse(data).success ? NULL_NODE : null),
  osVersion: data => {
    const parsed = osVersionSchema.safeParse(data);
    if (!parsed.success) return null;
    const os = parsed.data;
    const flags = os.secureElementFlags;
    return obj([
      ["isBootloader", lit(os.isBootloader)],
      ["isOsu", lit(os.isOsu)],
      ["targetId", lit(os.targetId)],
      ["seTargetId", lit(os.seTargetId ?? null)],
      ["mcuTargetId", lit(os.mcuTargetId ?? null)],
      ["seVersion", optionalVersionNode(os.seVersion)],
      ["mcuSephVersion", optionalVersionNode(os.mcuSephVersion)],
      ["mcuBootloaderVersion", optionalVersionNode(os.mcuBootloaderVersion)],
      ["hwVersion", hwVersionNode(os.hwVersion)],
      ["langId", lit(os.langId ?? null)],
      [
        "secureElementFlags",
        obj([
          ["isPinValidated", lit(flags.isPinValidated)],
          ["isOnboarded", lit(flags.isOnboarded)],
          ["isInRecoveryMode", lit(flags.isInRecoveryMode)],
          ["hasValidCertificate", lit(flags.hasValidCertificate)],
          ["isMcuCodeSigned", lit(flags.isMcuCodeSigned)],
        ]),
      ],
    ]);
  },
  battery: data => {
    const parsed = batterySchema.safeParse(data);
    if (!parsed.success) return null;
    const battery = parsed.data;
    if (typeof battery === "number") return lit(battery);
    return obj([
      ["charging", lit(CHARGING_MODES[battery.charging])],
      ["issueCharging", lit(battery.issueCharging)],
      ["issueTemperature", lit(battery.issueTemperature)],
      ["issueBattery", lit(battery.issueBattery)],
    ]);
  },
  listApps: data => {
    const parsed = listAppsSchema.safeParse(data);
    return parsed.success ? obj([["appsCount", lit(parsed.data.length)]]) : null;
  },
  ethAddress: data => {
    const parsed = ethAddressSchema.safeParse(data);
    if (!parsed.success) return null;
    const publicKey = canonicalise(parsed.data.publicKey);
    const address = canonicalise(parsed.data.address);
    const chainCodeAbsent = isMissing(parsed.data.chainCode);
    const chainCode = chainCodeAbsent ? null : canonicalise(parsed.data.chainCode);
    const chainCodeMissing = !chainCodeAbsent && chainCode === null;
    if (!publicKey || !address || chainCodeMissing) return null;
    return obj([
      ["publicKey", secretOf("PubKey", publicKey)],
      ["address", secretOf("Address", address)],
      ["chainCode", chainCode ? secretOf("ChainCode", chainCode) : NULL_NODE],
    ]);
  },
  ethAppConfiguration: data => {
    const parsed = ethAppConfigurationSchema.safeParse(data);
    if (!parsed.success) return null;
    return obj([
      ["blindSigningEnabled", lit(parsed.data.blindSigningEnabled)],
      ["web3ChecksEnabled", lit(parsed.data.web3ChecksEnabled)],
      ["web3ChecksOptIn", lit(parsed.data.web3ChecksOptIn)],
      ["version", versionNode(parsed.data.version)],
    ]);
  },
  signature: data =>
    signatureSchema.safeParse(data).success ? obj([["signature", lit("present")]]) : null,
  solanaPubKey: data => {
    const publicKey = typeof data === "string" ? canonicalise(data) : null;
    return publicKey ? secretOf("PubKey", publicKey) : null;
  },
};

export function projectKitResult(
  schemaId: KitSchemaId | undefined,
  kitResult: unknown,
  vocab: Vocabulary,
): PNode {
  if (schemaId === undefined || kitResult === undefined) return NULL_NODE;
  const error = errorEnvelope.safeParse(kitResult);
  if (error.success) {
    const errorCode = error.data.errorCode;
    const validCode = errorCode !== undefined && isErrorCode(errorCode);
    return obj([
      ["status", lit("ERROR")],
      ["errorCode", lit(validCode ? errorCode.toUpperCase() : null)],
    ]);
  }
  const success = successEnvelope.safeParse(kitResult);
  const data = success.success ? KIT_PROJECTORS[schemaId](success.data.data, vocab) : null;
  return data
    ? obj([
        ["status", lit("SUCCESS")],
        ["data", data],
      ])
    : NULL_NODE;
}
