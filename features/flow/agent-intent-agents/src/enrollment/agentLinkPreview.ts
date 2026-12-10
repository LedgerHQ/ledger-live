import type { AgentLinkValidation } from "./AgentEnrollment.types";

const ENROLLMENT_VERSION = "2";
const RECOVERY_VERSION = "3";
const COMPRESSED_PUBLIC_KEY = /^0[23][0-9a-f]{64}$/i;

const REQUIRED_FIELDS = [
  "publicKey",
  "name",
  "description",
  "source",
  "expiresAt",
  "signature",
] as const;

function readText(search: Readonly<Record<string, unknown>>, field: string): string | undefined {
  const value = search[field];
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

export function previewAgentLink(
  search: Readonly<Record<string, unknown>>,
  now: Date = new Date(),
): AgentLinkValidation {
  const recovery = search.v === RECOVERY_VERSION;
  if (!recovery && search.v !== ENROLLMENT_VERSION) {
    return { status: "invalid", reason: "outdated", recovery };
  }
  const [publicKey, name, description, source, expiresAt, signature] = REQUIRED_FIELDS.map(field =>
    readText(search, field),
  );
  if (!publicKey || !name || !description || !source || !expiresAt || !signature) {
    return { status: "invalid", reason: "incomplete", recovery };
  }
  if (!COMPRESSED_PUBLIC_KEY.test(publicKey)) {
    return { status: "invalid", reason: "unsupportedKey", recovery };
  }
  const expiry = Date.parse(expiresAt);
  if (Number.isNaN(expiry) || expiry <= now.getTime()) {
    return { status: "invalid", reason: "expired", recovery };
  }
  return {
    status: "valid",
    request: {
      publicKey,
      name,
      description,
      source,
      expiresAt,
      signature,
      ...(recovery && { recovery: true }),
    },
  };
}
