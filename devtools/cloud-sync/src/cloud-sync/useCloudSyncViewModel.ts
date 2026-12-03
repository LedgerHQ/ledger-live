import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CloudSyncSDK, type CloudSyncAuth, type UpdateEvent } from "@shared/cloud-sync";
import type { EncryptionKey } from "@shared/key-store";
import type { CloudSyncDevToolProps, TrustchainLiveState, TrustchainSDK } from "../types";

const LIVE_SLUG = "live";

export function useCloudSyncViewModel(props: CloudSyncDevToolProps) {
  const {
    createSdk,
    liveState,
    cloudSyncApiBaseUrl,
    trustchainApiBaseUrl,
    walletSyncVersion,
    useProd,
    setUseProd,
  } = props;

  const [version, setVersion] = useState(0);
  const [json, setJson] = useState("");
  const [listening, setListening] = useState(false);
  const [listenError, setListenError] = useState<string | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  const versionRef = useRef(version);
  versionRef.current = version;
  const walletSyncVersionRef = useRef(walletSyncVersion);
  walletSyncVersionRef.current = walletSyncVersion;
  const liveStateRef = useRef(liveState);
  liveStateRef.current = liveState;

  const saveNewUpdate = useCallback(async (event: UpdateEvent<Record<string, unknown>>) => {
    switch (event.type) {
      case "new-data":
        setVersion(event.version);
        setJson(event.data != null ? JSON.stringify(event.data, null, 2) : "");
        break;
      case "pushed-data":
        setVersion(event.version);
        break;
      case "deleted-data":
        setVersion(0);
        setJson("");
        break;
    }
  }, []);

  const trustchainSdk = useMemo(
    () => createSdk({ trustchainApiBaseUrl }),
    [createSdk, trustchainApiBaseUrl],
  );
  const sdk = useMemo(
    () =>
      new CloudSyncSDK({
        apiBaseUrl: cloudSyncApiBaseUrl,
        slug: LIVE_SLUG,
        getCurrentVersion: () => walletSyncVersionRef.current ?? versionRef.current,
        saveNewUpdate,
      }),
    [cloudSyncApiBaseUrl, trustchainSdk, saveNewUpdate],
  );

  // Stop listening when the SDK instance changes (e.g. STG/PROD toggle) to avoid stale subscriptions
  useEffect(() => {
    return () => {
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      setListening(false);
      setListenError(null);
    };
  }, [sdk]);

  const pull = useCallback(async () => {
    const access = cloudSyncAccessOf(trustchainSdk, liveState);
    if (!access) return;
    await sdk.pull(access.key, access.auth);
  }, [sdk, trustchainSdk, liveState]);

  const push = useCallback(async () => {
    const access = cloudSyncAccessOf(trustchainSdk, liveState);
    if (!access || !json.trim()) return;
    const data = JSON.parse(json);
    await sdk.push(access.key, access.auth, data);
  }, [sdk, trustchainSdk, liveState, json]);

  const destroy = useCallback(async () => {
    const access = cloudSyncAccessOf(trustchainSdk, liveState);
    if (!access) return;
    await sdk.destroy(access.key, access.auth);
  }, [sdk, trustchainSdk, liveState]);

  const listen = useCallback(async () => {
    const access = cloudSyncAccessOf(trustchainSdk, liveState);
    if (!access) return;
    if (unsubscribeRef.current) return;
    setListenError(null);
    setListening(true);
    try {
      const sub = sdk.listenNotifications(access.key, access.auth).subscribe({
        next: () => {
          const latest = cloudSyncAccessOf(trustchainSdk, liveStateRef.current);
          if (latest) {
            sdk.pull(latest.key, latest.auth).catch(e => {
              setListenError(String(e));
              setListening(false);
              unsubscribeRef.current?.();
              unsubscribeRef.current = null;
            });
          }
        },
        complete: () => {
          setListening(false);
          unsubscribeRef.current = null;
        },
        error: e => {
          setListenError(String(e));
          setListening(false);
          unsubscribeRef.current = null;
        },
      });
      unsubscribeRef.current = () => sub.unsubscribe();
    } catch (e) {
      setListenError(String(e));
      setListening(false);
    }
  }, [sdk, trustchainSdk, liveState]);

  const stopListen = useCallback(() => {
    unsubscribeRef.current?.();
    unsubscribeRef.current = null;
    setListening(false);
    setListenError(null);
  }, []);

  const isReady = !!(liveState?.trustchain && liveState.memberCredentials);
  const canPush = isReady && !!json.trim();

  // Effective version — prefer the app's Redux version when available
  const displayVersion = walletSyncVersion ?? version;

  return {
    version: displayVersion,
    json,
    setJson,
    listening,
    listenError,
    isReady,
    canPush,
    pull,
    push,
    destroy,
    listen,
    stopListen,
    liveState,
    cloudSyncApiBaseUrl,
    useProd,
    setUseProd,
  };
}

export type CloudSyncViewModel = ReturnType<typeof useCloudSyncViewModel>;

// The host app's v1 objects as Cloud Sync's key and auth, or null until it has both.
function cloudSyncAccessOf(
  trustchainSdk: TrustchainSDK,
  liveState: TrustchainLiveState | null,
): { key: EncryptionKey; auth: CloudSyncAuth } | null {
  const trustchain = liveState?.trustchain;
  const memberCredentials = liveState?.memberCredentials;
  if (!trustchain || !memberCredentials) return null;
  return {
    key: {
      id: trustchain.rootId,
      path: trustchain.applicationPath,
      encrypt: data => trustchainSdk.encryptUserData(trustchain, data),
      decrypt: data => trustchainSdk.decryptUserData(trustchain, data),
    },
    auth: {
      withAuth: (job, policy) => trustchainSdk.withAuth(trustchain, memberCredentials, job, policy),
    },
  };
}
