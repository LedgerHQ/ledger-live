import { getCloudSyncApi, makeCipher, type CloudSyncAuth, type JWT } from "@shared/cloud-sync";
import type { EncryptionKey } from "@shared/key-store";
import { liveSlug } from "../cloudSync/liveSlug";

/**
 * The delete, re-encrypt and upload sequence both rotation hooks share. Takes the side before the
 * rotation, returns what to run on the side after it: the old token is taken before the key
 * rotates, the data is deleted under the old tree, then the current state is uploaded under the
 * new one when there is a saved document.
 */
export function reencryptOnRotation({
  cloudSyncApiBaseUrl,
  getCurrentWSState,
}: RotationReencryptionParams): (
  previous: RotationSide,
) => Promise<(next: RotationSide) => Promise<void>> {
  return async function beforeRotation(previous) {
    const oldJwt = await freshToken(previous.auth);
    return async function afterRotation(next) {
      const api = getCloudSyncApi(cloudSyncApiBaseUrl);
      await api.deleteData(oldJwt, liveSlug, previous.key);
      const newJwt = await freshToken(next.auth);
      const { version, data } = getCurrentWSState();
      if (!data) return;
      const payload = await makeCipher(next.key).encrypt(data);
      await api.uploadData(newJwt, liveSlug, version, payload, next.key);
    };
  };
}

/** What both rotation hooks take from the app. */
export type RotationReencryptionParams = Readonly<{
  /** Base URL of the Cloud Sync API, from the app's environment parameters. */
  cloudSyncApiBaseUrl: string;
  /** The saved Ledger Wallet document and its version, read when the rotation completes. */
  getCurrentWSState: () => { data: unknown; version: number };
}>;

/** One side of a rotation: the key that locates and encrypts its data, the auth of its tree. */
export type RotationSide = Readonly<{ key: EncryptionKey; auth: CloudSyncAuth }>;

function freshToken(auth: CloudSyncAuth): Promise<JWT> {
  return auth.withAuth(jwt => Promise.resolve(jwt), "refresh");
}
