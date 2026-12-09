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
  const kind = recovery ? "recovery" : "enrollment";
  if (!recovery && search.v !== ENROLLMENT_VERSION) {
    return {
      status: "invalid",
      message: `This ${kind} link comes from an outdated agent CLI. Update your agent's wallet-cli, then start ${kind} again.`,
    };
  }
  const [publicKey, name, description, source, expiresAt, signature] = REQUIRED_FIELDS.map(field =>
    readText(search, field),
  );
  if (!publicKey || !name || !description || !source || !expiresAt || !signature) {
    return {
      status: "invalid",
      message: `This ${kind} link is incomplete. Ask your agent for a new link.`,
    };
  }
  if (!COMPRESSED_PUBLIC_KEY.test(publicKey)) {
    return {
      status: "invalid",
      message: `This ${kind} link has an agent key Ledger Wallet can't add. Ask your agent for a new link.`,
    };
  }
  const expiry = Date.parse(expiresAt);
  if (Number.isNaN(expiry) || expiry <= now.getTime()) {
    return {
      status: "invalid",
      message: `This ${kind} link has expired. Start ${kind} again from your agent.`,
    };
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
