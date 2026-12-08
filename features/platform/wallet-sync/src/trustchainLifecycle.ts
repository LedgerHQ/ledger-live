import { getCloudSyncApi, makeCipher } from "@shared/cloud-sync";
import {
  v1CloudSyncAuth,
  v1CloudSyncKey,
  type V1MemberCredentials,
  type V1Trustchain,
  type V1TrustchainSdk,
} from "./legacy/v1CloudSyncAccess";
import { liveSlug } from "./cloudSync/liveSlug";

/** The hook the v1 SDK calls on a key rotation, to re-encrypt the document under the new key. */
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
      const oldJwt = await oldAuth(jwt => Promise.resolve(jwt), "refresh");
      return async newTrustchain => {
        const api = getCloudSyncApi(cloudSyncApiBaseUrl);
        await api.deleteData(oldJwt, liveSlug, v1CloudSyncKey(trustchainSdk, oldTrustchain));
        const newAuth = v1CloudSyncAuth(trustchainSdk, newTrustchain, memberCredentials);
        const newJwt = await newAuth(jwt => Promise.resolve(jwt), "refresh");
        const { version, data } = getCurrentWSState();
        if (!data) return;
        const newKey = v1CloudSyncKey(trustchainSdk, newTrustchain);
        const payload = await makeCipher(newKey).encrypt(data);
        await api.uploadData(newJwt, liveSlug, version, payload, newKey);
      };
    },
  };
}
