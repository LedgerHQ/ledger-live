import type { App18Identity } from "@domain/entity-agent-intent-identity";
import {
  app18SeedGuard,
  ensureApp18Identity,
  type IdentityStorePort,
} from "@features/platform-agent-intent";
import type { TrustchainSession } from "@features/platform-intent-wallet-sync";

type App18IdentityOnSessionInput = Readonly<{
  store: IdentityStorePort;
  persist: () => Promise<unknown>;
  ledgerSyncRootId: string | undefined;
}>;

export function ensureApp18IdentityOnSession(
  session: TrustchainSession,
  { store, persist, ledgerSyncRootId }: App18IdentityOnSessionInput,
): Promise<App18Identity> {
  return ensureApp18Identity(
    {
      store,
      trustchain: session.sdk,
      persist,
      runDeviceStep: deviceStep => {
        const onInitialResponse = app18SeedGuard(deviceStep);
        return session.sdk.getOrCreateTrustchain(
          session.deviceId,
          deviceStep.memberCredentials,
          onInitialResponse ? { ...session.callbacks, onInitialResponse } : session.callbacks,
        );
      },
    },
    ledgerSyncRootId === undefined ? {} : { ledgerSyncRootId },
  );
}
