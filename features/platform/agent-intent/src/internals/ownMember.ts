import type {
  MemberCredentials,
  Trustchain,
  TrustchainMember,
  TrustchainStream,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import {
  App18MemberMissingError,
  App18StreamClosedError,
  App18StreamMissingError,
} from "../errors";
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
  return ownMemberOf(stream, memberCredentials);
}

/** This wallet's member in an App-18 application stream already read. */
export function ownMemberOf(
  stream: TrustchainStream | undefined,
  memberCredentials: MemberCredentials,
): TrustchainMember {
  if (stream === undefined) throw new App18StreamMissingError();
  if (stream.closed) throw new App18StreamClosedError();
  const member = stream.members.find(({ id }) => sameId(id, memberCredentials.pubkey));
  if (member === undefined) throw new App18MemberMissingError();
  return member;
}
