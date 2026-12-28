import { encodeAgentMemberName } from "@ledgerhq/agent-intent-sdk";
import { AgentNameTooLongError } from "../errors";
import { MEMBER_NAME_MAX_BYTES } from "./constants";

/** The SDK's encoding, within what a Ledger device takes, also for a name no link check saw. */
export function encodeDeviceMemberName(name: string): string {
  if (new TextEncoder().encode(name).length > MEMBER_NAME_MAX_BYTES) {
    throw new AgentNameTooLongError();
  }
  const encoded = encodeAgentMemberName(name);
  if (new TextEncoder().encode(encoded).length > MEMBER_NAME_MAX_BYTES) {
    throw new AgentNameTooLongError();
  }
  return encoded;
}

/** The key ring SDK reads member names back without a leading byte order mark. */
export function isSameMemberName(listed: string, name: string): boolean {
  const withoutMark = (value: string) => value.replace(/^\uFEFF+/, "");
  return withoutMark(listed) === withoutMark(name);
}
