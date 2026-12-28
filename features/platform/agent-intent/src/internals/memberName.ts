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
