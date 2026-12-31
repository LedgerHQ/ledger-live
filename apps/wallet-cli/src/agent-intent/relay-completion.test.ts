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

  function startEnrollment(authenticate: () => Promise<void>, linkValidMs = 60_000) {
    const identity = createSoftwareAgentIdentity();
    const host = createRelayHost("production", linkValidMs);
    const request = createAgentEnrollmentRequest(identity, {
      name: "Relay test",
      description: "Delivers an approval twice",
      source: "other",
      expiresAt: new Date(Date.now() + linkValidMs).toISOString(),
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
    return {
      host,
      waiting,
      reported,
      persisted,
      deliver: () => candidate.deliver(approval),
      closePage: () => candidate.close(),
    };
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

  describe("when the wait ends during a check", () => {
    const blocked = new Error("keycloak is blocked");
    let otherSignalListeners: NodeJS.SignalsListener[];

    beforeEach(() => {
      otherSignalListeners = process.listeners("SIGINT");
      process.removeAllListeners("SIGINT");
    });

    afterEach(() => {
      otherSignalListeners.forEach(listener => process.on("SIGINT", listener));
    });

    function pendingCheck() {
      const started = Promise.withResolvers<void>();
      const result = Promise.withResolvers<void>();
      const check = () => {
        started.resolve();
        return result.promise;
      };
      return { check, started: started.promise, pass: result.resolve, fail: result.reject };
    }

    async function closePageDuring({ check, started }: ReturnType<typeof pendingCheck>) {
      const enrollment = startEnrollment(check);
      const delivery = enrollment.deliver().catch(() => undefined);
      await started;
      enrollment.closePage();
      await delivery;
      return enrollment;
    }

    it("gives the reason in the final error only, once the page is closed", async () => {
      const pending = pendingCheck();
      const { waiting, reported, persisted } = await closePageDuring(pending);

      pending.fail(blocked);

      await expect(waiting).rejects.toMatchObject({
        message: expect.stringMatching(
          /^Enrollment relay closed .* verified: keycloak is blocked$/,
        ),
        cause: blocked,
      });
      expect(reported).toEqual([]);
      expect(persisted).toEqual([]);
    });

    it("saves nothing when the check passes after the page is closed", async () => {
      const pending = pendingCheck();
      const { waiting, persisted } = await closePageDuring(pending);

      pending.pass();

      await expect(waiting).rejects.toThrow(/^Enrollment relay closed .* acknowledged\.$/);
      expect(persisted).toEqual([]);
    });

    it("gives the reason of a retry that outlives the link", async () => {
      const retry = pendingCheck();
      const checks = [() => Promise.reject(new Error("first failure")), retry.check];
      const { deliver, waiting, reported } = startEnrollment(() => checks.shift()!(), 500);
      await expect(deliver()).rejects.toThrow();
      const redelivery = deliver().catch(() => undefined);
      await retry.started;
      await redelivery;

      retry.fail(blocked);

      await expect(waiting).rejects.toMatchObject({
        message: expect.stringMatching(/verified: keycloak is blocked$/),
        cause: blocked,
      });
      expect(reported).toHaveLength(1);
    });

    it("ends at once on a signal, with the reason of the check before it", async () => {
      const retry = pendingCheck();
      const checks = [() => Promise.reject(blocked), retry.check];
      const { deliver, waiting } = startEnrollment(() => checks.shift()!());
      await expect(deliver()).rejects.toThrow();
      deliver().catch(() => undefined);
      await retry.started;

      process.emit("SIGINT");

      await expect(waiting).rejects.toMatchObject({
        message: expect.stringMatching(/^Interrupted\. .* verified: keycloak is blocked$/),
        cause: blocked,
      });
    });

    it("stops waiting for the check on a signal after the page is closed", async () => {
      const { waiting } = await closePageDuring(pendingCheck());

      process.emit("SIGINT");

      await expect(waiting).rejects.toThrow("Enrollment relay closed");
    });
  });
});
