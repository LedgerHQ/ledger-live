import { getCloudSyncApi, makeCipher } from "@shared/cloud-sync";
import {
  v1CloudSyncAuth,
  v1CloudSyncKey,
  type V1MemberCredentials,
  type V1Trustchain,
  type V1TrustchainSdk,
} from "./legacy/v1CloudSyncAccess";

export const liveSlug = "live";

/** The v1 lifecycle hook of the trustchain SDK, which re-encrypts the document on a rotation. */
export type TrustchainLifecycle = {
  onTrustchainRotation: (
    trustchainSdk: V1TrustchainSdk,
    oldTrustchain: V1Trustchain,
    memberCredentials: V1MemberCredentials,
  ) => Promise<(newTrustchain: V1Trustchain) => Promise<void>>;
};

export function trustchainLifecycle({
  cloudSyncApiBaseUrl,
  getCurrentWSState,
}: {
  cloudSyncApiBaseUrl: string;
  getCurrentWSState: () => { data: unknown; version: number };
}): TrustchainLifecycle {
  return {
    onTrustchainRotation: async (trustchainSdk, oldTrustchain, memberCredentials) => {
      const oldAuth = v1CloudSyncAuth(trustchainSdk, oldTrustchain, memberCredentials);
      const oldJwt = await oldAuth.withAuth(jwt => Promise.resolve(jwt), "refresh");
      return async newTrustchain => {
        const api = getCloudSyncApi(cloudSyncApiBaseUrl);
        await api.deleteData(oldJwt, liveSlug, v1CloudSyncKey(trustchainSdk, oldTrustchain));
        const newAuth = v1CloudSyncAuth(trustchainSdk, newTrustchain, memberCredentials);
        const newJwt = await newAuth.withAuth(jwt => Promise.resolve(jwt), "refresh");
        const { version, data } = getCurrentWSState();
        if (!data) return;
        const newKey = v1CloudSyncKey(trustchainSdk, newTrustchain);
        const payload = await makeCipher(newKey).encrypt(data);
        await api.uploadData(newJwt, liveSlug, version, payload, newKey);
      };
    },
  };
}
