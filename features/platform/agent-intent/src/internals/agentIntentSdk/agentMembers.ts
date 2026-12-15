// Copied from @ledgerhq/agent-intent-sdk 74cde86 (src/agentMembers.ts); replace with the SDK once the wallet depends on it.
import { AgentIntentSdkError } from "./bytes";
import { AGENT_NAME_MAX_LENGTH } from "./requestFields";

export type AgentIntentTrustchainMember = { id: string; name: string; permissions: number };

const MEMBER_NAME_NAMESPACE = "agent-intent";
const MEMBER_NAME_VERSION = "v1";
// LKRP's identify-only `Permissions.MEMBER`, which App-18 gives every agent.
const AGENT_MEMBER_PERMISSIONS = 0;
// The device takes an AddMember APDU of 255 bytes at most, and the command adds 45 to the name.
export const MEMBER_NAME_MAX_BYTES = 210;

export function encodeBrowserMemberName(name: string): string {
  assertDisplayName(name);
  return storableMemberName(
    `${MEMBER_NAME_NAMESPACE}:${MEMBER_NAME_VERSION}:browser:${encodeURIComponent(name)}`,
  );
}

export function encodeAgentMemberName(name: string): string {
  assertDisplayName(name);
  return storableMemberName(name);
}

export function isAgentMember(member: Pick<AgentIntentTrustchainMember, "permissions">): boolean {
  return member.permissions === AGENT_MEMBER_PERMISSIONS;
}

export function normalizeAgentKey(pubkey: string): string {
  return pubkey.toLowerCase();
}

function assertDisplayName(name: string): void {
  if (name.trim().length === 0 || name.length > AGENT_NAME_MAX_LENGTH) {
    throw new AgentIntentSdkError(
      `Trustchain member display name must be nonempty and at most ${AGENT_NAME_MAX_LENGTH} UTF-16 code units.`,
    );
  }
  // LKRP would store a lone surrogate, such as a name cut in the middle of an emoji, as U+FFFD.
  if (/\p{Surrogate}/u.test(name)) {
    throw new AgentIntentSdkError("Trustchain member display name must be well-formed Unicode.");
  }
}

function storableMemberName(memberName: string): string {
  if (new TextEncoder().encode(memberName).length > MEMBER_NAME_MAX_BYTES) {
    throw new AgentIntentSdkError(
      `Trustchain member name must be at most ${MEMBER_NAME_MAX_BYTES} bytes in UTF-8.`,
    );
  }
  return memberName;
}
