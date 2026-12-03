import type { Observable } from "rxjs";
import type { EncryptionKey } from "@shared/key-store";
import { TrustchainOutdated, type CloudSyncAuth, type JWT } from "../cloud-sync-types";
import { getCloudSyncApi } from "./api";
import { makeCipher } from "./cipher";

export class CloudSyncInvalidPayload extends Error {
  override name = "CloudSyncInvalidPayload";
  constructor(context: string) {
    super(`CloudSyncSDK ${context}: payload must be an object`);
  }
}

export type UpdateEvent<Data> =
  | { type: "new-data"; data: Data; version: number }
  | { type: "pushed-data"; data: Data; version: number }
  | { type: "deleted-data" };

/** Cloud Sync of one document: each call takes the stream's key and its auth. */
export interface CloudSyncSDKInterface<Data> {
  push(key: EncryptionKey, auth: CloudSyncAuth, data: Data): Promise<void>;
  pull(key: EncryptionKey, auth: CloudSyncAuth): Promise<void>;
  destroy(key: EncryptionKey, auth: CloudSyncAuth): Promise<void>;
  listenNotifications(key: EncryptionKey, auth: CloudSyncAuth): Observable<number>;
}

/** only the envelope: validating the whole document here would let one bad slice break every module */
function assertPayloadObject(data: unknown, context: string): void {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new CloudSyncInvalidPayload(context);
  }
}

export class CloudSyncSDK<
  Data extends Record<string, unknown> = Record<string, unknown>,
> implements CloudSyncSDKInterface<Data> {
  private readonly slug: string;
  private readonly getCurrentVersion: () => number | undefined;
  private readonly saveNewUpdate: (updateEvent: UpdateEvent<Data>) => Promise<void>;
  private readonly api: ReturnType<typeof getCloudSyncApi>;

  constructor({
    apiBaseUrl,
    slug,
    getCurrentVersion,
    saveNewUpdate,
  }: {
    apiBaseUrl: string;
    slug: string;
    getCurrentVersion: () => number | undefined;
    saveNewUpdate: (event: UpdateEvent<Data>) => Promise<void>;
  }) {
    this.slug = slug;
    this.getCurrentVersion = getCurrentVersion;
    this.saveNewUpdate = saveNewUpdate;
    this.push = this.decorateMethod("push", this.push);
    this.pull = this.decorateMethod("pull", this.pull);
    this.destroy = this.decorateMethod("destroy", this.destroy);
    this.api = getCloudSyncApi(apiBaseUrl);
  }

  async push(key: EncryptionKey, auth: CloudSyncAuth, data: Data): Promise<void> {
    assertPayloadObject(data, "push");
    const base64 = await makeCipher<Data>(key).encrypt(data);
    const version = (this.getCurrentVersion() || 0) + 1;
    const response = await auth.withAuth(jwt =>
      this.api.uploadData(jwt, this.slug, version, base64, key),
    );
    switch (response.status) {
      case "updated":
        await this.saveNewUpdate({ type: "pushed-data", version, data });
        break;
      case "out-of-sync":
        break;
    }
  }

  async pull(key: EncryptionKey, auth: CloudSyncAuth): Promise<void> {
    const response = await auth.withAuth(jwt =>
      this.api.fetchData(jwt, this.slug, this.getCurrentVersion(), key),
    );
    switch (response.status) {
      case "no-data": {
        const version = this.getCurrentVersion();
        if (version) {
          await this.saveNewUpdate({ type: "deleted-data" });
          throw new TrustchainOutdated();
        }
        break;
      }
      case "up-to-date":
        break;
      case "out-of-sync": {
        const json = await makeCipher<Data>(key).decrypt(response.payload);
        assertPayloadObject(json, "pull");
        const version = response.version;
        await this.saveNewUpdate({ type: "new-data", data: json, version });
        break;
      }
    }
  }

  async destroy(key: EncryptionKey, auth: CloudSyncAuth): Promise<void> {
    await auth.withAuth(jwt => this.api.deleteData(jwt, this.slug, key));
    await this.saveNewUpdate({ type: "deleted-data" });
  }

  listenNotifications(_key: EncryptionKey, auth: CloudSyncAuth): Observable<number> {
    const getFreshJwt = (): Promise<JWT> => auth.withAuth(jwt => Promise.resolve(jwt), "refresh");
    return this.api.listenNotifications(getFreshJwt, this.slug);
  }

  private lock: string | null = null;
  private decorateMethod<R, A extends unknown[]>(
    methodName: string,
    f: (...args: A) => Promise<R>,
  ): (...args: A) => Promise<R> {
    return async (...args) => {
      const { lock } = this;
      if (lock) throw new Error("CloudSyncSDK locked (" + this.lock + ")");
      try {
        this.lock = methodName;
        return await f.apply(this, args);
      } finally {
        this.lock = null;
      }
    };
  }
}
