import { useLayoutEffect, useMemo, useRef } from "react";
import { type AgentProfileList, useGetAgentProfilesQuery } from "@domain/api-agent-intent";
import { selectPersistedAgentIntentIdentity } from "@domain/entity-agent-intent-identity";
import type {
  AgentEnrollmentPort,
  AgentEnrollmentSteps,
  AgentLinkRequest,
} from "@features/flow-agent-intent-agents";
import {
  AgentRecoveryTrustchainMismatchError,
  createAgentEnrollment,
  type AgentAccessStatus,
} from "@features/platform-agent-intent";
import { trustchainSelector } from "@ledgerhq/ledger-key-ring-protocol/store";
import { useContactsLedgerSyncActivationDrawer } from "LLM/features/Contacts/hooks/useContactsLedgerSyncActivationDrawer";
import { useSelector, useStore } from "~/context/hooks";
import { saveAgentIntentIdentity } from "~/db";
import { appConfig } from "~/setup";
import { selectCanUseAgentIntentApi } from "../identity/selectCanUseAgentIntentApi";
import { signedLinkRequest, validateEnrollmentLink } from "./agentLinkValidation";
import { createEnrollmentProgress } from "./enrollmentProgress";
import { ensureApp18IdentityOnSession } from "./ensureApp18IdentityOnSession";
import { possibleCommitStore } from "./possibleCommitStore";
import { accessStatusOf, useAgentAccess } from "./useAgentAccess";
import { useAgentDeviceStep } from "./useAgentDeviceStep";
import { useAgentProfilePort } from "./useAgentProfilePort";

type Search = Readonly<Record<string, unknown>>;

const NO_AGENTS: AgentProfileList = { profiles: [], unreadable: [] };

class AgentLedgerSyncRequiredError extends Error {
  override name = "AgentLedgerSyncRequiredError";
}

function app18StatusOf(
  list: AgentProfileList | undefined,
  agentPublicKey: string,
): AgentAccessStatus {
  if (!list) return "unknown";
  const isAgent = (key: string | undefined) => key?.toLowerCase() === agentPublicKey.toLowerCase();
  const isListed =
    list.profiles.some(({ agentPubkey }) => isAgent(agentPubkey)) ||
    list.unreadable.some(({ id }) => isAgent(id));
  return isListed ? "present" : "missing";
}

export function useAgentEnrollmentPort(search: Search) {
  const store = useStore();
  const access = useAgentAccess();
  const profiles = useAgentProfilePort();
  const { runOnDevice, deviceStep } = useAgentDeviceStep();
  const { ledgerSyncActivationDrawer, openLedgerSyncActivationDrawer } =
    useContactsLedgerSyncActivationDrawer();
  const canListAgents = useSelector(selectCanUseAgentIntentApi);
  const { data: agentProfiles } = useGetAgentProfilesQuery(undefined, { skip: !canListAgents });
  const agentProfilesRef = useRef(agentProfiles);
  useLayoutEffect(() => {
    agentProfilesRef.current = access.hasIdentity ? agentProfiles : NO_AGENTS;
  });

  const port = useMemo<AgentEnrollmentPort>(() => {
    const persistIdentity = () =>
      Promise.resolve().then(() =>
        saveAgentIntentIdentity(selectPersistedAgentIntentIdentity(store.getState())),
      );
    const startEnrollment = (request: AgentLinkRequest): AgentEnrollmentSteps => {
      const environment = access.environment();
      const linkRequest = signedLinkRequest(search, environment, request);
      const enrollment = createAgentEnrollment(
        {
          store: access.identityStore(),
          profiles,
          possibleCommits: possibleCommitStore,
          relayBaseUrl: appConfig.trustchainApiBaseUrl,
        },
        linkRequest,
      );
      return {
        connect: () => enrollment.connect(),
        runDeviceSteps: async () => {
          const isRecovery = request.recovery === true;
          if (isRecovery && !access.hasIdentity) throw new AgentRecoveryTrustchainMismatchError();
          if (!isRecovery && !trustchainSelector(store.getState())) {
            openLedgerSyncActivationDrawer();
            throw new AgentLedgerSyncRequiredError();
          }
          const ledgerSync = access.ledgerSync();
          return runOnDevice(async (deviceSession, progress) => {
            const enrollmentProgress = createEnrollmentProgress(progress.show);
            const session = {
              ...deviceSession,
              callbacks: enrollmentProgress.trackConfirmations(deviceSession.callbacks),
            };
            const identity = access.hasIdentity
              ? access.identity()
              : await ensureApp18IdentityOnSession(session, {
                  store: access.identityStore(),
                  persist: persistIdentity,
                  ledgerSyncRootId: ledgerSync?.rootId,
                });
            const holdsAccountAccess = await access
              .app16Membership(session)
              .hasMember(linkRequest.publicKey);
            enrollmentProgress.startRegistration();
            return enrollment.runDeviceSteps(session, {
              identity,
              environment,
              ...(ledgerSync && { ledgerSync }),
              app16: accessStatusOf(holdsAccountAccess),
              onAgentRegistered: enrollmentProgress.agentRegistered,
            });
          });
        },
        saveProfile: options => enrollment.saveProfile(options),
        deliver: () => enrollment.deliver(),
        reject: async () =>
          enrollment.reject({
            app18: app18StatusOf(agentProfilesRef.current, linkRequest.publicKey),
            app16: accessStatusOf(await access.hasLedgerSyncMember(linkRequest.publicKey)),
          }),
        close: () => enrollment.close(),
      };
    };
    return {
      canListAgents,
      validateLink: linkSearch => validateEnrollmentLink(linkSearch, access.environment()),
      startEnrollment,
    };
  }, [access, canListAgents, openLedgerSyncActivationDrawer, profiles, runOnDevice, search, store]);

  return { port, deviceStep, ledgerSyncActivationDrawer };
}
