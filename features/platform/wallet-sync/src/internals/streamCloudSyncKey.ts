import type { CloudSyncKey } from "@shared/cloud-sync";
import type { KeyRingStream } from "@features/platform-key-ring";

/**
 * The stream as a Cloud Sync key: its tree and path locate the data, and it encrypts and
 * decrypts. The stream itself is the Cloud Sync auth.
 */
export function streamCloudSyncKey(stream: KeyRingStream): CloudSyncKey {
  return {
    rootId: stream.ref.treeId,
    path: stream.ref.streamPath,
    encrypt: data => stream.encrypt(data),
    decrypt: data => stream.decrypt(data),
  };
}
