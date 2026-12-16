import { useMemo } from "react";
import {
  agentIntentEnvironmentOfSession,
  createIdentityStore,
  ledgerSyncRootIdFor,
  selectAgentIntentAuthIdentity,
  type AgentAccessStatus,
  type App16MembershipPort,
  type LedgerSyncContext,
} from "@features/platform-agent-intent";
import {
  acceptLedgerSyncResult,
  type TrustchainSession,
} from "@features/platform-intent-wallet-sync";
import { TrustchainEjected } from "@ledgerhq/ledger-key-ring-protocol/errors";
import {
  memberCredentialsSelector,
  setTrustchain,
  trustchainSelector,
} from "@ledgerhq/ledger-key-ring-protocol/store";
import type { TrustchainMember } from "@ledgerhq/ledger-key-ring-protocol/types";
import { useDispatch, useSelector, useStore } from "~/context/hooks";
import type { State } from "~/reducers/types";
import { appConfig, appConfigSession } from "~/setup";
import { useCreateSessionSdk } from "../../WalletSync/deviceIntents/useCreateSessionSdk";
import { useTrustchainSdk, useTrustchainSdkSetup } from "../../WalletSync/hooks/useTrustchainSdk";

const currentEnvironment = () => agentIntentEnvironmentOfSession(appConfigSession);

const selectIdentity = (state: State) => selectAgentIntentAuthIdentity(state, currentEnvironment());

const isMemberOf = (agentPublicKey: string) => (member: TrustchainMember) =>
  member.id.toLowerCase() === agentPublicKey.toLowerCase();

export const accessStatusOf = (holdsAccess: boolean | undefined): AgentAccessStatus => {
  if (holdsAccess === undefined) return "unknown";
  return holdsAccess ? "present" : "missing";
};

export function useAgentAccess() {
  const store = useStore();
  const dispatch = useDispatch();
  const hasIdentity = useSelector(state => selectIdentity(state) !== undefined);
  const ledgerSyncSdk = useTrustchainSdk();
  const ledgerSyncApiBaseUrl = useTrustchainSdkSetup().context.apiBaseUrl;
  const createLedgerSyncSessionSdk = useCreateSessionSdk();

  return useMemo(() => {
    const identity = () => {
      const stored = selectIdentity(store.getState());
      if (!stored) throw new Error("This wallet has no Agent Intent identity yet");
      return stored;
    };

    const ledgerSync = (): LedgerSyncContext | undefined => {
      const trustchain = trustchainSelector(store.getState());
      const rootId = ledgerSyncRootIdFor({
        trustchainApiBaseUrl: appConfig.trustchainApiBaseUrl,
        ledgerSync: { apiBaseUrl: ledgerSyncApiBaseUrl, trustchain },
      });
      if (!trustchain || rootId === undefined) return undefined;
      return {
        rootId,
        applicationPath: trustchain.applicationPath,
        environment: currentEnvironment(),
      };
    };

    const ledgerSyncMembers = async () => {
      const state = store.getState();
      const trustchain = trustchainSelector(state);
      const memberCredentials = memberCredentialsSelector(state);
      if (!trustchain || !memberCredentials) return undefined;
      const members = await ledgerSyncSdk.getMembers(trustchain, memberCredentials);
      return { trustchain, memberCredentials, members };
    };

    const hasLedgerSyncMember = async (agentPublicKey: string) => {
      const ledgerSyncState = await ledgerSyncMembers().catch(() => undefined);
      return ledgerSyncState?.members.some(isMemberOf(agentPublicKey));
    };

    const app16Membership = (session: TrustchainSession): App16MembershipPort => ({
      hasMember: hasLedgerSyncMember,
      removeMember: async agentPublicKey => {
        const ledgerSyncState = await ledgerSyncMembers();
        if (!ledgerSyncState) throw new TrustchainEjected("Ledger Sync is not set up");
        const { trustchain, memberCredentials, members } = ledgerSyncState;
        const member = members.find(isMemberOf(agentPublicKey));
        if (!member) return;
        const rotated = await createLedgerSyncSessionSdk(session.connection).removeMember(
          session.deviceId,
          trustchain,
          memberCredentials,
          member,
          session.callbacks,
        );
        dispatch(acceptLedgerSyncResult(setTrustchain(rotated), memberCredentials));
      },
    });

    return {
      hasIdentity,
      environment: currentEnvironment,
      identityStore: () => createIdentityStore(store, currentEnvironment()),
      identity,
      ledgerSync,
      hasLedgerSyncMember,
      app16Membership,
    };
  }, [
    store,
    dispatch,
    hasIdentity,
    ledgerSyncSdk,
    ledgerSyncApiBaseUrl,
    createLedgerSyncSessionSdk,
  ]);
}
