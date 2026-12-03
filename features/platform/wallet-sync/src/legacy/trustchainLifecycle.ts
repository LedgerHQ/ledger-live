import { reencryptOnRotation, type RotationSide } from "../internals/rotationReencryption";
import {
  v1CloudSyncAuth,
  v1EncryptionKey,
  type V1MemberCredentials,
  type V1Trustchain,
  type V1TrustchainSdk,
} from "./v1CloudSyncAccess";

/**
 * Re-encrypts the Ledger Wallet document on a v1 trustchain rotation, for callers that still
 * drive the v1 trustchain SDK. Its only caller is the web-tools trustchain playground
 * (`apps/web-tools/src/trustchain/components/App.tsx`), through the `./legacy` subpath.
 *
 * @deprecated Register `createRotationReencryption` on the key ring lifecycle of
 * `@features/platform-key-ring`.
 */
export function trustchainLifecycle({
  cloudSyncApiBaseUrl,
  getCurrentWSState,
}: {
  cloudSyncApiBaseUrl: string;
  getCurrentWSState: () => { data: unknown; version: number };
}): TrustchainLifecycle {
  const beforeRotation = reencryptOnRotation({ cloudSyncApiBaseUrl, getCurrentWSState });
  return {
    async onTrustchainRotation(trustchainSdk, oldTrustchain, memberCredentials) {
      const afterRotation = await beforeRotation(
        trustchainSide(trustchainSdk, oldTrustchain, memberCredentials),
      );
      return newTrustchain =>
        afterRotation(trustchainSide(trustchainSdk, newTrustchain, memberCredentials));
    },
  };
}

/** The v1 lifecycle hook of the trustchain SDK, which re-encrypts the document on a rotation. */
export type TrustchainLifecycle = {
  onTrustchainRotation: (
    trustchainSdk: V1TrustchainSdk,
    oldTrustchain: V1Trustchain,
    memberCredentials: V1MemberCredentials,
  ) => Promise<(newTrustchain: V1Trustchain) => Promise<void>>;
};

// v1 callers hold the trustchain itself: it locates the data and the SDK encrypts with it.
function trustchainSide(
  trustchainSdk: V1TrustchainSdk,
  trustchain: V1Trustchain,
  memberCredentials: V1MemberCredentials,
): RotationSide {
  return {
    key: v1EncryptionKey(trustchainSdk, trustchain),
    auth: v1CloudSyncAuth(trustchainSdk, trustchain, memberCredentials),
  };
}
