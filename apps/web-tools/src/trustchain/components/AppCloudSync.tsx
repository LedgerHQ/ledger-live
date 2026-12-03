import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { MemberCredentials, Trustchain } from "@ledgerhq/ledger-key-ring-protocol/types";
import { useTrustchainSDK } from "../context";
import { CloudSyncSDK, type CloudSyncAuth, UpdateEvent } from "@shared/cloud-sync";
import type { EncryptionKey } from "@shared/key-store";
import { liveSchema, liveSlug } from "./walletSync";
import type { DistantDocument } from "@shared/cloud-sync-module";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getDefaultAccountName } from "@domain/entity-account-name";
import { v4 as uuid } from "uuid";
import { Actionable } from "./Actionable";
import { JsonEditor } from "./JsonEditor";
import useEnv from "../useEnv";

export function AppWalletSync({
  trustchain,
  memberCredentials,
  version,
  setVersion,
  data,
  setData,
  forceReadOnlyData,
  readOnly,
  takeControl,
}: {
  trustchain: Trustchain;
  setTrustchain: (t: Trustchain | null) => void;
  memberCredentials: MemberCredentials;
  data: DistantDocument | null;
  setData: (d: DistantDocument | null) => void;
  version: number;
  setVersion: (n: number) => void;
  forceReadOnlyData?: DistantDocument | null;
  readOnly?: boolean;
  takeControl?: () => void;
}) {
  const trustchainSdk = useTrustchainSDK();
  const cloudSyncApiBaseUrl = useEnv("CLOUD_SYNC_API_STAGING");

  const [json, setJson] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (forceReadOnlyData) {
      setData(forceReadOnlyData);
      setJson(JSON.stringify(forceReadOnlyData, null, 2));
    }
  }, [forceReadOnlyData, setData]);

  const onJsonEditorChange = useCallback(
    (value: string) => {
      setJson(value);
      try {
        if (!value.trim()) {
          setData(null);
          setError(null);
          return;
        }
        const data = JSON.parse(value);
        liveSchema.parse(data);
        setData(data);
        setError(null);
      } catch (e) {
        setError("Invalid data: " + String(e));
      }
    },
    [setData],
  );

  const versionRef = useRef(version);
  useEffect(() => {
    versionRef.current = version;
  }, [version]);

  const getCurrentVersion = useCallback(() => versionRef.current, []);

  const saveNewUpdate = useCallback(
    async (event: UpdateEvent<DistantDocument>) => {
      switch (event.type) {
        case "new-data":
          setVersion(event.version);
          setData(event.data);
          setJson(event.data ? JSON.stringify(event.data, null, 2) : "");
          break;
        case "pushed-data":
          setVersion(event.version);
          break;
        case "deleted-data":
          setVersion(0);
          setJson("");
          setData(null);
          break;
      }
    },
    [setVersion, setData, setJson],
  );

  const walletSyncSdk = useMemo(() => {
    return new CloudSyncSDK({
      apiBaseUrl: cloudSyncApiBaseUrl,
      slug: liveSlug,
      getCurrentVersion,
      saveNewUpdate,
    });
  }, [cloudSyncApiBaseUrl, getCurrentVersion, saveNewUpdate]);

  // The v1 trustchain and member as Cloud Sync's key and auth, through the v1 SDK.
  const { key, auth } = useMemo(
    (): { key: EncryptionKey; auth: CloudSyncAuth } => ({
      key: {
        id: trustchain.rootId,
        path: trustchain.applicationPath,
        encrypt: data => trustchainSdk.encryptUserData(trustchain, data),
        decrypt: data => trustchainSdk.decryptUserData(trustchain, data),
      },
      auth: {
        withAuth: (job, policy) =>
          trustchainSdk.withAuth(trustchain, memberCredentials, job, policy),
      },
    }),
    [trustchainSdk, trustchain, memberCredentials],
  );

  const onPull = useCallback(async () => {
    await walletSyncSdk.pull(key, auth);
  }, [key, auth, walletSyncSdk]);

  const onPush = useCallback(async () => {
    if (!data) return;
    await walletSyncSdk.push(key, auth, data);
  }, [key, auth, walletSyncSdk, data]);

  const onGenRandomAccountData = useCallback(() => {
    const accountNames: Record<string, string> = {};
    const accounts = Array(Math.floor(5 * Math.random()))
      .fill(0)
      .map(() => {
        const account = genAccount(uuid());
        let name = getDefaultAccountName(account);
        if (Math.random() > 0.5) {
          name = "Renamed " + name;
        }
        accountNames[account.id] = name;
        return {
          id: account.id,
          currencyId: account.currency.id,
          index: account.index,
          seedIdentifier: account.seedIdentifier,
          derivationMode: account.derivationMode,
          freshAddress: account.freshAddress,
        };
      });
    const data = { accounts, accountNames };
    setData(data);
    setJson(JSON.stringify(data, null, 2));
  }, [setData]);

  const onDestroy = useCallback(async () => {
    await walletSyncSdk.destroy(key, auth);
  }, [key, auth, walletSyncSdk]);

  const [onUnsubscribe, setSubscription] = useState<null | (() => void)>(null);

  const onListen = useCallback(async () => {
    await new Promise((success, failure) => {
      let pending = false;
      async function poll() {
        try {
          if (pending) return;
          pending = true;
          await walletSyncSdk.pull(key, auth);
        } finally {
          pending = false;
        }
      }

      const subscription = walletSyncSdk.listenNotifications(key, auth).subscribe({
        next: () => {
          poll();
        },
        complete: () => {
          setSubscription(null);
          success(null);
        },
        error: failure,
      });
      setSubscription(() => () => {
        setSubscription(null);
        subscription.unsubscribe();
        success(null);
      });
    });
  }, [key, auth, walletSyncSdk]);

  return (
    <div className="flex flex-col gap-8">
      {readOnly ? (
        <div className="flex items-center gap-8 body-2 text-muted">
          <span>Accounts Sync was enabled. The data is read-only.</span>
          <Button size="sm" appearance="transparent" onClick={() => takeControl && takeControl()}>
            Take Control Back
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-8 flex-wrap">
          <Actionable action={onPull} buttonTitle="Pull" inputs={[]} />
          <Actionable action={onPush} buttonTitle="Push" inputs={[]} />
          <Actionable action={onGenRandomAccountData} buttonTitle="Random" inputs={[]} />
          <Actionable action={onDestroy} buttonTitle="Destroy" inputs={[]} />
          <Actionable action={onListen} buttonTitle="Listen" inputs={[]} />
          {onUnsubscribe ? (
            <Button size="sm" appearance="transparent" onClick={onUnsubscribe}>
              Stop
            </Button>
          ) : null}
        </div>
      )}
      <div className="border border-base rounded-lg overflow-hidden">
        <JsonEditor value={json} onChange={onJsonEditorChange} readOnly={readOnly} />
      </div>
      {error ? <p className="text-error body-3">{error}</p> : null}
    </div>
  );
}
