import "../live-common-setup";
import {
  createAgentEnrollmentChannelCandidate,
  createAgentEnrollmentRequest,
  createSoftwareAgentIdentity,
  serializeAgentEnrollmentCompletion,
  type AgentEnrollmentRequestV2,
} from "@ledgerhq/agent-intent-sdk";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createInMemoryRelay } from "../testing/in-memory-relay";
import { AGENT_INTENT_TRUSTCHAIN_URLS } from "../key-ring/constants";
import { createRelayHost, waitForRelayCompletion } from "./relay";

const originalWebSocket = globalThis.WebSocket;

describe("waitForRelayCompletion over the SDK's relay host", () => {
  let relay: ReturnType<typeof createInMemoryRelay>;

  beforeEach(() => {
    relay = createInMemoryRelay();
    globalThis.WebSocket = function () {
      return relay.connectHost();
    } as unknown as typeof WebSocket;
  });

  afterEach(() => {
    globalThis.WebSocket = originalWebSocket;
  });

  function startEnrollment(authenticate: () => Promise<void>) {
    const identity = createSoftwareAgentIdentity();
    const host = createRelayHost("production", 60_000);
    const request = createAgentEnrollmentRequest(identity, {
      name: "Relay test",
      description: "Delivers an approval twice",
      source: "other",
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      channel: host.binding,
    }) as AgentEnrollmentRequestV2;
    const approval = serializeAgentEnrollmentCompletion({
      agentPubkey: identity.publicKey,
      trustchainId: "app18-root",
      accountAccess: {
        mode: "direct-app16-key-reader",
        environment: "production",
        trustchainId: "app16-root",
        applicationPath: "m/0'/16'/0'",
      },
    });
    const reported: unknown[] = [];
    const persisted: unknown[] = [];

    const waiting = waitForRelayCompletion(
      host,
      {
        request,
        authenticate,
        persist: async completion => {
          persisted.push(completion);
        },
        onUnverified: error => reported.push(error),
      },
      "Interrupted.",
    );
    const candidate = createAgentEnrollmentChannelCandidate({
      request,
      relayBaseUrl: AGENT_INTENT_TRUSTCHAIN_URLS.production,
      webSocketFactory: relay.connectCandidate,
    });
    return { host, waiting, reported, persisted, deliver: () => candidate.deliver(approval) };
  }

  it("reports a failed check and still accepts the approval delivered again", async () => {
    const blocked = new Error("keycloak is blocked");
    const checks = [() => Promise.reject(blocked), () => Promise.resolve()];
    const enrollment = startEnrollment(() => checks.shift()!());

    await expect(enrollment.deliver()).rejects.toThrow();
    expect(enrollment.reported).toEqual([blocked]);
    expect(enrollment.persisted).toEqual([]);

    await enrollment.deliver();
    expect(await enrollment.waiting).toMatchObject({ trustchainId: "app18-root" });
    expect(enrollment.persisted).toHaveLength(1);
    expect(enrollment.reported).toEqual([blocked]);
  });

  it("ends with the reason the approval could not be verified, as text and as the cause", async () => {
    const blocked = new Error("keycloak is blocked");
    const { host, waiting, deliver, persisted } = startEnrollment(() => Promise.reject(blocked));
    await expect(deliver()).rejects.toThrow();

    host.close();

    await expect(waiting).rejects.toMatchObject({
      message:
        "This enrollment host session has been closed. The approval arrived but could not be " +
        "verified: keycloak is blocked",
      cause: blocked,
    });
    expect(persisted).toEqual([]);
  });
});
