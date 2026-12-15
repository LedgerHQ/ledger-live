import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import type {
  MemberCredentials,
  Trustchain,
  TrustchainSDK,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import type { KeyRingStream, KeyRingStreamRef } from "../../types";
import { withKeyRingErrors } from "./withKeyRingErrors";

/** The public reference of a v1 trustchain's application stream. */
export function streamRefOf(trustchain: Trustchain): KeyRingStreamRef {
  return {
    treeId: KeyRingTreeIdSchema.parse(trustchain.rootId),
    streamPath: trustchain.applicationPath,
  };
}

/** A `KeyRingStream` on the v1 SDK, bound to `trustchain` as it is now and published as `ref`. */
export function v1Stream(
  sdk: TrustchainSDK,
  trustchain: Trustchain,
  ref: KeyRingStreamRef,
  memberCredentials: MemberCredentials,
): KeyRingStream {
  return {
    ref,
    withAuth(job, policy) {
      return withKeyRingErrors(() => sdk.withAuth(trustchain, memberCredentials, job, policy));
    },
    encrypt(data) {
      return withKeyRingErrors(() => sdk.encryptUserData(trustchain, data));
    },
    decrypt(data) {
      return withKeyRingErrors(() => sdk.decryptUserData(trustchain, data));
    },
  };
}
