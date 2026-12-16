import { useLayoutEffect, useMemo, useRef } from "react";
import { type AgentProfileList, useGetAgentProfilesQuery } from "@domain/api-agent-intent";
import type {
  AgentEnrollmentPort,
  AgentEnrollmentSteps,
  AgentLinkRequest,
} from "@features/flow-agent-intent-agents";
import { createAgentEnrollment, type AgentAccessStatus } from "@features/platform-agent-intent";
import { appConfig } from "~/setup";
import { signedLinkRequest, validateEnrollmentLink } from "./agentLinkValidation";
import { possibleCommitStore } from "./possibleCommitStore";
import { accessStatusOf, useAgentAccess } from "./useAgentAccess";
import { useAgentDeviceStep } from "./useAgentDeviceStep";
import { useAgentProfilePort } from "./useAgentProfilePort";

type Search = Readonly<Record<string, unknown>>;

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
  const access = useAgentAccess();
  const profiles = useAgentProfilePort();
  const { runOnDevice, deviceStep } = useAgentDeviceStep();
  const { data: agentProfiles } = useGetAgentProfilesQuery();
  const agentProfilesRef = useRef(agentProfiles);
  useLayoutEffect(() => {
    agentProfilesRef.current = agentProfiles;
  });

  const port = useMemo<AgentEnrollmentPort>(() => {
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
          const identity = access.identity();
          const ledgerSync = access.ledgerSync();
          return runOnDevice(async session => {
            const holdsAccountAccess = await access
              .app16Membership(session)
              .hasMember(linkRequest.publicKey);
            return enrollment.runDeviceSteps(session, {
              identity,
              environment,
              ...(ledgerSync && { ledgerSync }),
              app16: accessStatusOf(holdsAccountAccess),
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
      validateLink: linkSearch => validateEnrollmentLink(linkSearch, access.environment()),
      ...(access.hasIdentity && { startEnrollment }),
    };
  }, [access, profiles, runOnDevice, search]);

  return { port, deviceStep };
}
