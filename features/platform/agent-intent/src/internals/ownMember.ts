import type {
  MemberCredentials,
  Trustchain,
  TrustchainMember,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { App18MemberMissingError, App18StreamMissingError } from "../errors";
import type { TrustchainPort } from "../ports/trustchain";
import { sameId } from "./storedIdentity";

export async function findOwnMember(
  port: Pick<TrustchainPort, "getApplicationStream">,
  trustchain: Trustchain,
  memberCredentials: MemberCredentials,
): Promise<TrustchainMember> {
  const stream = await port.getApplicationStream(trustchain, memberCredentials, {
    ignorePermissionsChecks: true,
  });
  if (stream === undefined) throw new App18StreamMissingError();
  const member = stream.members.find(({ id }) => sameId(id, memberCredentials.pubkey));
  if (member === undefined) throw new App18MemberMissingError();
  return member;
}
