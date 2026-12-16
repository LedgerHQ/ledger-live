import { configureStore } from "@reduxjs/toolkit";
import agentIntentIdentityReducer, {
  AGENT_INTENT_IDENTITY_KEY,
  importAgentIntentIdentity,
  selectAgentIntentIdentityRecord,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { createIdentityStore } from "@features/platform-agent-intent";
import type { TrustchainSession } from "@features/platform-intent-wallet-sync";
import type {
  GetOrCreateTrustchainCallbacks,
  MemberCredentials,
  Trustchain,
  TrustchainSDK,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { TrustchainResultType } from "@ledgerhq/ledger-key-ring-protocol/types";
import { buildDeviceConnection } from "../../WalletSync/deviceIntents/__tests__/ledgerSyncIntentTestKit";
import { ensureApp18IdentityOnSession } from "./ensureApp18IdentityOnSession";

const ENVIRONMENT = "production";
const CREDENTIALS: MemberCredentials = {
  pubkey: `02${"c".repeat(64)}`,
  privatekey: "1".repeat(64),
};
const LEDGER_SYNC_ROOT = "ledger-sync-root";
const APP_18: Trustchain = {
  rootId: LEDGER_SYNC_ROOT,
  applicationPath: "m/0'/18'/0'",
  walletSyncEncryptionKey: "key",
};
const OWN_STREAM = {
  path: APP_18.applicationPath,
  members: [{ id: CREDENTIALS.pubkey, name: "Phone", permissions: 0x03 }],
  closed: false,
};

function setup() {
  const reduxStore = configureStore({
    reducer: { [AGENT_INTENT_IDENTITY_KEY]: agentIntentIdentityReducer },
  });
  reduxStore.dispatch(importAgentIntentIdentity(undefined));
  const sdk = {
    initMemberCredentials: jest.fn().mockResolvedValue(CREDENTIALS),
    getOrCreateTrustchain: jest
      .fn<Promise<unknown>, [string, MemberCredentials, GetOrCreateTrustchainCallbacks?]>()
      .mockResolvedValue({ type: TrustchainResultType.created, trustchain: APP_18 }),
    restoreTrustchain: jest.fn().mockResolvedValue(APP_18),
    getApplicationStream: jest.fn().mockResolvedValue(OWN_STREAM),
  };
  const session: TrustchainSession = {
    sdk: sdk as unknown as TrustchainSDK,
    deviceId: "compat-1",
    callbacks: {},
    connection: buildDeviceConnection("session-1"),
  };
  const persist = jest.fn().mockResolvedValue(undefined);
  const store = createIdentityStore(reduxStore, ENVIRONMENT);
  const storedRecord = () => selectAgentIntentIdentityRecord(reduxStore.getState(), ENVIRONMENT);
  return { reduxStore, sdk, session, persist, store, storedRecord };
}

describe("ensureApp18IdentityOnSession", () => {
  it("should add this wallet to the App-18 trustchain of the seed on the enrollment session", async () => {
    const { sdk, session, persist, store, storedRecord } = setup();

    const identity = await ensureApp18IdentityOnSession(session, {
      store,
      persist,
      ledgerSyncRootId: LEDGER_SYNC_ROOT,
    });

    expect(identity).toEqual({ memberCredentials: CREDENTIALS, trustchain: APP_18 });
    expect(storedRecord()).toEqual({ memberCredentials: CREDENTIALS, trustchain: APP_18 });
    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledWith(
      "compat-1",
      CREDENTIALS,
      expect.objectContaining({ onInitialResponse: expect.any(Function) }),
    );
  });

  it("should write the pending credentials to disk before the device adds them", async () => {
    const { sdk, session, persist, store } = setup();

    await ensureApp18IdentityOnSession(session, { store, persist, ledgerSyncRootId: undefined });

    expect(persist).toHaveBeenCalledTimes(1);
    expect(persist.mock.invocationCallOrder[0]).toBeLessThan(
      sdk.getOrCreateTrustchain.mock.invocationCallOrder[0],
    );
  });

  it("should refuse the trustchain of another seed than the Ledger Sync one", async () => {
    const { sdk, session, persist, store } = setup();
    sdk.getOrCreateTrustchain.mockImplementation(async (_deviceId, _credentials, callbacks) => {
      callbacks?.onInitialResponse?.({ "other-root": { "m/": [] } });
      return { type: TrustchainResultType.created, trustchain: APP_18 };
    });

    await expect(
      ensureApp18IdentityOnSession(session, { store, persist, ledgerSyncRootId: LEDGER_SYNC_ROOT }),
    ).rejects.toMatchObject({ name: "App18IdentitySeedMismatchError" });
  });

  it("should use the stored identity without asking the device", async () => {
    const { reduxStore, sdk, session, persist, store } = setup();
    reduxStore.dispatch(
      setAgentIntentIdentityRecord({
        environment: ENVIRONMENT,
        record: { memberCredentials: CREDENTIALS, trustchain: APP_18 },
      }),
    );

    const identity = await ensureApp18IdentityOnSession(session, {
      store,
      persist,
      ledgerSyncRootId: LEDGER_SYNC_ROOT,
    });

    expect(identity.trustchain.rootId).toBe(LEDGER_SYNC_ROOT);
    expect(sdk.getOrCreateTrustchain).not.toHaveBeenCalled();
    expect(persist).not.toHaveBeenCalled();
  });
});
