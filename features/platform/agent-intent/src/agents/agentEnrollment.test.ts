import type {
  Trustchain,
  TrustchainDeviceCallbacks,
  TrustchainMember,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { AGENT_OBJECT_PATH, agentStream, createAgentSession } from "../__tests__/agentTestKit";
import { enrollmentRequest, recoveryRequest } from "../__tests__/agentLinkKit";
import { namedError } from "../__tests__/identityTestKit";
import {
  AgentAccountAccessIncompleteError,
  AgentAccountAccessPossibleError,
  AgentCompletionStartedError,
  AgentEnrollmentCommittedError,
  AgentEnrollmentRejectedError,
  AgentRecoveryTrustchainMismatchError,
  AgentRequestExpiredError,
  AgentStreamNotListedError,
} from "../errors";
import { openAgentChannel } from "../internals/agentChannel";
import type { PossibleCommit } from "../ports/agents";
import type { AgentLinkRequest } from "./agentLink";
import { createAgentEnrollment } from "./agentEnrollment";
import type { LedgerSyncContext } from "./app16AgentAccess";

jest.mock("../internals/agentChannel", () => ({
  ...jest.requireActual("../internals/agentChannel"),
  openAgentChannel: jest.fn(),
}));

const STREAM_PATH = `${AGENT_OBJECT_PATH}/0'`;
const ledgerSync: LedgerSyncContext = {
  rootId: "root-1",
  applicationPath: "m/0'/16'/0'",
  environment: "production",
};

type CreateStream = (
  deviceId: string,
  trustchain: Trustchain,
  path: string,
  member: TrustchainMember,
  callbacks?: TrustchainDeviceCallbacks,
) => Promise<void>;

const markKey = ({ signature, trustchainId }: Pick<PossibleCommit, "signature" | "trustchainId">) =>
  `${signature}@${trustchainId}`;

function setup(request: AgentLinkRequest = enrollmentRequest()) {
  const harness = createAgentSession();
  let created = false;
  harness.sdk.getStreams.mockImplementation(async () =>
    created
      ? [agentStream(STREAM_PATH, [{ id: request.publicKey, name: request.name, permissions: 0 }])]
      : [],
  );
  const createStream = (implementation: CreateStream) =>
    harness.sdk.createStreamWithDevice.mockImplementation(implementation);
  createStream(async () => {
    created = true;
  });
  const marks = new Map<string, PossibleCommit>();
  const possibleCommits = {
    mark: jest.fn(async (commit: PossibleCommit) => void marks.set(markKey(commit), commit)),
    has: jest.fn(async (signature: string, trustchainId?: string) =>
      [...marks.values()].some(
        mark =>
          mark.signature === signature &&
          (trustchainId === undefined || mark.trustchainId === trustchainId),
      ),
    ),
    hasForAgent: jest.fn(async (agentKey: string) =>
      [...marks.values()].some(mark => mark.agentKey === agentKey),
    ),
    forget: jest.fn(
      async (signature: string, trustchainId: string) =>
        void marks.delete(markKey({ signature, trustchainId })),
    ),
  };
  const profiles = {
    create: jest.fn<Promise<void>, [string, unknown]>().mockResolvedValue(undefined),
    update: jest
      .fn<Promise<"updated" | "missing">, [string, unknown]>()
      .mockResolvedValue("updated"),
    delete: jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined),
  };
  const channel = {
    connect: jest.fn<Promise<void>, []>().mockResolvedValue(undefined),
    deliver: jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined),
    reject: jest.fn<Promise<void>, []>().mockResolvedValue(undefined),
    close: jest.fn(),
  };
  jest.mocked(openAgentChannel).mockReturnValue(channel);
  const enrollment = createAgentEnrollment(
    { store: harness.store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
    request,
  );
  const steps = {
    identity: harness.identity,
    environment: "production" as const,
    app16: "missing" as const,
  };
  return {
    ...harness,
    marks,
    possibleCommits,
    profiles,
    channel,
    enrollment,
    request,
    steps,
    createStream,
    markCreated: () => {
      created = true;
    },
  };
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  const settle: { resolve?: (value: T) => void } = {};
  const promise = new Promise<T>(resolve => {
    settle.resolve = resolve;
  });
  return { promise, resolve: value => settle.resolve?.(value) };
}

const deliveredPayload = (channel: { deliver: jest.Mock }) =>
  JSON.parse(String(channel.deliver.mock.calls[0]?.[0]));

describe("createAgentEnrollment", () => {
  it("should open the relay of the link's environment for this request", () => {
    const { request } = setup();

    expect(openAgentChannel).toHaveBeenCalledWith(request, "https://relay", undefined);
  });

  it("should add the agent, share account access and deliver a version 2 completion", async () => {
    const { enrollment, session, steps, channel, sdk, marks, request } = setup();

    const result = await enrollment.runDeviceSteps(session, { ...steps, ledgerSync });
    await enrollment.deliver();

    expect(result).toMatchObject({
      app18: { trustchainId: "root-1", streamPath: STREAM_PATH },
      accountAccess: { applicationPath: "m/0'/16'/1'" },
    });
    expect(sdk.addMemberToApplicationWithDevice).toHaveBeenCalledTimes(1);
    expect(deliveredPayload(channel)).toMatchObject({ version: 2, agentPubkey: request.publicKey });
    expect(marks.size).toBe(0);
  });

  it("should report the agent registered before sharing account access", async () => {
    const { enrollment, session, steps, sdk } = setup();
    const onAgentRegistered = jest.fn(() => {
      expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
    });

    await enrollment.runDeviceSteps(session, { ...steps, ledgerSync, onAgentRegistered });

    expect(onAgentRegistered).toHaveBeenCalledTimes(1);
    expect(sdk.addMemberToApplicationWithDevice).toHaveBeenCalledTimes(1);
  });

  it("should deliver a version 1 completion when the user keeps account access private", async () => {
    const { enrollment, session, steps, channel, sdk } = setup();

    await enrollment.runDeviceSteps(session, steps);
    await enrollment.deliver();

    expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
    expect(deliveredPayload(channel)).toMatchObject({ version: 1 });
  });

  it("should mark the request with the agent, its expiry and the trustchain before the device step", async () => {
    const { enrollment, session, steps, possibleCommits, request } = setup();

    await enrollment.runDeviceSteps(session, steps);

    expect(possibleCommits.mark).toHaveBeenCalledWith({
      signature: request.signature,
      agentKey: request.publicKey,
      expiresAt: request.expiresAt,
      trustchainId: steps.identity.trustchain.rootId,
    });
  });

  it("should share one run between overlapping calls", async () => {
    const { enrollment, session, steps, sdk } = setup();

    await Promise.all([
      enrollment.runDeviceSteps(session, steps),
      enrollment.runDeviceSteps(session, steps),
    ]);

    expect(sdk.createStreamWithDevice).toHaveBeenCalledTimes(1);
  });

  describe("an agent that may already hold account access", () => {
    it.each(["present", "unknown"] as const)(
      "should refuse to go on without sharing it again when its access is %s, before any device step",
      async app16 => {
        const { enrollment, session, steps, sdk } = setup();

        await expect(
          enrollment.runDeviceSteps(session, { ...steps, app16 }),
        ).rejects.toBeInstanceOf(AgentAccountAccessPossibleError);
        expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
      },
    );

    it.each(["present", "unknown"] as const)(
      "should go on when the user shares it again and its access is %s",
      async app16 => {
        const { enrollment, session, steps } = setup();

        await expect(
          enrollment.runDeviceSteps(session, { ...steps, ledgerSync, app16 }),
        ).resolves.toMatchObject({ accountAccess: { applicationPath: "m/0'/16'/1'" } });
      },
    );

    it("should go on for a recovery, which keeps the access it had", async () => {
      const { enrollment, session, steps } = setup(recoveryRequest());

      await expect(
        enrollment.runDeviceSteps(session, { ...steps, app16: "present" }),
      ).resolves.toMatchObject({ app18: { trustchainId: "root-1" } });
    });
  });

  describe("after a failed account access step", () => {
    it("should skip the App-18 step on a retry", async () => {
      const { enrollment, session, steps, sdk } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("disconnected"));

      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "disconnected",
      );
      await enrollment.runDeviceSteps(session, { ...steps, ledgerSync });

      expect(sdk.createStreamWithDevice).toHaveBeenCalledTimes(1);
      expect(sdk.addMemberToApplicationWithDevice).toHaveBeenCalledTimes(2);
    });

    it("should refuse to deliver a completion without the access that may have been shared", async () => {
      const { enrollment, session, steps, sdk, channel } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("timeout"));

      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "timeout",
      );

      await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentAccountAccessIncompleteError);
      expect(channel.deliver).not.toHaveBeenCalled();
    });
  });

  describe("a failed App-18 step", () => {
    it("should forget the mark when the user refused on the device", async () => {
      const { enrollment, session, steps, createStream, marks, sdk } = setup();
      createStream(async (...[, , , , callbacks]) => {
        callbacks?.onEndRequestUserInteraction?.();
        throw namedError("UserRefusedOnDevice");
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow("failure");

      expect(marks.size).toBe(0);
      expect(sdk.getStreams).toHaveBeenCalledTimes(1);
    });

    it("should forget the mark when the backend lists no stream for the agent", async () => {
      const { enrollment, session, steps, createStream, marks } = setup();
      createStream(async (...[, , , , callbacks]) => {
        callbacks?.onEndRequestUserInteraction?.();
        throw new Error("network down after login");
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow(
        "network down after login",
      );

      expect(marks.size).toBe(0);
    });

    it("should keep the mark when the backend lists the agent's stream", async () => {
      const { enrollment, session, steps, createStream, marks, markCreated } = setup();
      createStream(async () => {
        markCreated();
        throw new Error("response lost after signing");
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow(
        "response lost after signing",
      );

      expect(marks.size).toBe(1);
    });

    it("should keep the mark of another trustchain when a retry on a new root lists no stream", async () => {
      const { enrollment, session, steps, createStream, marks, sdk } = setup();
      createStream(async () => {
        sdk.restoreTrustchain.mockRejectedValueOnce(new Error("offline"));
        throw new Error("offline");
      });
      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow("offline");
      createStream(async () => {
        throw new Error("relay down");
      });
      const onAnotherRoot = {
        ...steps,
        identity: {
          ...steps.identity,
          trustchain: { ...steps.identity.trustchain, rootId: "root-2" },
        },
      };

      await expect(enrollment.runDeviceSteps(session, onAnotherRoot)).rejects.toThrow("relay down");

      expect([...marks.values()].map(mark => mark.trustchainId)).toEqual([
        steps.identity.trustchain.rootId,
      ]);
      await expect(enrollment.reject({ app18: "missing" })).rejects.toBeInstanceOf(
        AgentEnrollmentCommittedError,
      );
    });

    it("should keep the mark when the device created the stream but the backend does not list it yet", async () => {
      const { enrollment, session, steps, createStream, marks } = setup();
      createStream(async () => undefined);

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentStreamNotListedError,
      );

      expect(marks.size).toBe(1);
      await expect(enrollment.reject({ app18: "missing" })).rejects.toBeInstanceOf(
        AgentEnrollmentCommittedError,
      );
    });

    it("should keep an earlier attempt's mark when a retry is refused on the device", async () => {
      const { enrollment, session, steps, createStream, marks } = setup();
      createStream(async () => undefined);
      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentStreamNotListedError,
      );
      createStream(async () => {
        throw namedError("UserRefusedOnDevice");
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow();

      expect(marks.size).toBe(1);
      await expect(enrollment.reject({ app18: "missing" })).rejects.toBeInstanceOf(
        AgentEnrollmentCommittedError,
      );
    });

    it("should keep the mark when the backend cannot be read", async () => {
      const { enrollment, session, steps, createStream, marks, sdk } = setup();
      createStream(async () => {
        sdk.restoreTrustchain.mockRejectedValue(new Error("offline"));
        throw new Error("offline");
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow("offline");

      expect(marks.size).toBe(1);
    });
  });

  describe("reject", () => {
    it("should reject a request nothing was committed for", async () => {
      const { enrollment, channel } = setup();

      await enrollment.reject({ app18: "missing" });

      expect(channel.reject).toHaveBeenCalledTimes(1);
    });

    it.each(["present", "unknown"] as const)(
      "should refuse when the agent's App-18 access is %s",
      async app18 => {
        const { enrollment, channel } = setup();

        await expect(enrollment.reject({ app18 })).rejects.toBeInstanceOf(
          AgentEnrollmentCommittedError,
        );
        expect(channel.reject).not.toHaveBeenCalled();
      },
    );

    it("should refuse when an earlier request of the same agent may have committed", async () => {
      const { enrollment, possibleCommits, request } = setup();
      await possibleCommits.mark({
        signature: "earlier-link",
        agentKey: request.publicKey,
        expiresAt: "2099-01-01T00:00:00.000Z",
        trustchainId: "root-1",
      });

      await expect(enrollment.reject({ app18: "missing" })).rejects.toBeInstanceOf(
        AgentEnrollmentCommittedError,
      );
    });

    it("should refuse while the device steps run, before their mark is written", async () => {
      const { enrollment, session, steps, channel, possibleCommits, marks } = setup();
      const markWritten = deferred<undefined>();
      possibleCommits.mark.mockImplementationOnce(async commit => {
        await markWritten.promise;
        marks.set(markKey(commit), commit);
        return undefined;
      });

      const running = enrollment.runDeviceSteps(session, steps);

      await expect(enrollment.reject({ app18: "missing" })).rejects.toBeInstanceOf(
        AgentEnrollmentCommittedError,
      );
      markWritten.resolve(undefined);
      await running;
      expect(channel.reject).not.toHaveBeenCalled();
    });

    it("should refuse the device steps once a rejection started", async () => {
      const { enrollment, session, steps, possibleCommits, sdk, channel } = setup();
      const marksRead = deferred<boolean>();
      possibleCommits.has.mockImplementationOnce(() => marksRead.promise);

      const rejecting = enrollment.reject({ app18: "missing" });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentEnrollmentRejectedError,
      );
      marksRead.resolve(false);
      await rejecting;
      expect(channel.reject).toHaveBeenCalledTimes(1);
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
    });

    it("should allow the device steps when the marks cannot be read", async () => {
      const { enrollment, session, steps, possibleCommits, channel } = setup();
      possibleCommits.has.mockRejectedValueOnce(new Error("storage unavailable"));

      await expect(enrollment.reject({ app18: "missing" })).rejects.toThrow("storage unavailable");

      await expect(enrollment.runDeviceSteps(session, steps)).resolves.toBeDefined();
      expect(channel.reject).not.toHaveBeenCalled();
    });

    it("should keep refusing the device steps after a rejection the relay may have sent", async () => {
      const { enrollment, session, steps, channel, sdk } = setup();
      channel.reject.mockRejectedValueOnce(new Error("socket closed"));

      await expect(enrollment.reject({ app18: "missing" })).rejects.toThrow("socket closed");

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentEnrollmentRejectedError,
      );
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
    });

    it("should allow the device steps after a refused rejection", async () => {
      const { enrollment, session, steps } = setup();

      await expect(enrollment.reject({ app18: "present" })).rejects.toBeInstanceOf(
        AgentEnrollmentCommittedError,
      );

      await expect(enrollment.runDeviceSteps(session, steps)).resolves.toBeDefined();
    });

    it("should refuse after the device steps succeeded", async () => {
      const { enrollment, session, steps } = setup();

      await enrollment.runDeviceSteps(session, steps);

      await expect(enrollment.reject({ app18: "missing" })).rejects.toBeInstanceOf(
        AgentEnrollmentCommittedError,
      );
    });
  });

  describe("saveProfile", () => {
    it("should create the profile of an enrolled agent with its avatar", async () => {
      const { enrollment, profiles, request } = setup();

      await enrollment.saveProfile({ iconRef: "icon-1" });

      expect(profiles.create).toHaveBeenCalledWith(request.publicKey, {
        name: request.name,
        description: request.description,
        source: request.source,
        iconRef: "icon-1",
      });
      expect(profiles.update).not.toHaveBeenCalled();
    });

    it("should save the name and description the user edited", async () => {
      const { enrollment, profiles, request } = setup();

      await enrollment.saveProfile({ name: "Savings bot", description: "Saves monthly." });

      expect(profiles.create).toHaveBeenCalledWith(request.publicKey, {
        name: "Savings bot",
        description: "Saves monthly.",
        source: request.source,
      });
    });

    it("should update the profile of a recovered agent", async () => {
      const { enrollment, profiles } = setup(recoveryRequest("root-1"));

      await enrollment.saveProfile();

      expect(profiles.update).toHaveBeenCalledTimes(1);
      expect(profiles.create).not.toHaveBeenCalled();
    });

    it("should create the profile of a recovered agent whose profile was deleted", async () => {
      const { enrollment, profiles } = setup(recoveryRequest("root-1"));
      profiles.update.mockResolvedValue("missing");

      await enrollment.saveProfile();

      expect(profiles.create).toHaveBeenCalledTimes(1);
    });
  });

  describe("recovery", () => {
    it("should skip account access and deliver a recovery completion", async () => {
      const { enrollment, session, steps, sdk, channel, request } = setup(
        recoveryRequest("root-1"),
      );

      await enrollment.runDeviceSteps(session, { ...steps, ledgerSync });
      await enrollment.deliver();

      expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
      expect(deliveredPayload(channel)).toMatchObject({
        version: 3,
        requestSignature: request.signature,
      });
    });

    it("should refuse a recovery whose trustchain id differs only in case, as the agent would", async () => {
      const { enrollment, session, steps, sdk } = setup(recoveryRequest("ROOT-1"));

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentRecoveryTrustchainMismatchError,
      );
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
    });

    it("should refuse a recovery for another trustchain and forget the mark", async () => {
      const { enrollment, session, steps, marks } = setup(recoveryRequest("root-9"));

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentRecoveryTrustchainMismatchError,
      );
      expect(marks.size).toBe(0);
    });
  });

  it("should not deliver before the device steps", async () => {
    const { enrollment, channel } = setup();

    await expect(enrollment.deliver()).rejects.toThrow("device steps");
    expect(channel.deliver).not.toHaveBeenCalled();
  });
});

describe("createAgentEnrollment review fixes", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should refuse the device steps once the delivery started, and after its acknowledgement", async () => {
    const { enrollment, session, steps, sdk, channel } = setup();
    await enrollment.runDeviceSteps(session, steps);
    const ack = deferred<void>();
    channel.deliver.mockReturnValueOnce(ack.promise);

    const delivering = enrollment.deliver();

    await expect(
      enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
    ).rejects.toBeInstanceOf(AgentCompletionStartedError);
    ack.resolve();
    await delivering;
    await expect(
      enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
    ).rejects.toBeInstanceOf(AgentCompletionStartedError);
    expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
  });

  it("should start no device step once the request expired", async () => {
    const { enrollment, session, steps, request, marks, sdk } = setup();
    jest.spyOn(Date, "now").mockReturnValue(Date.parse(request.expiresAt));

    await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
      AgentRequestExpiredError,
    );
    expect(marks.size).toBe(0);
    expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should not grant account access once the request expired after the App-18 step", async () => {
    const { enrollment, session, steps, request, sdk } = setup();
    await enrollment.runDeviceSteps(session, steps);
    jest.spyOn(Date, "now").mockReturnValue(Date.parse(request.expiresAt) + 1);

    await expect(
      enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
    ).rejects.toBeInstanceOf(AgentRequestExpiredError);
    expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
  });

  it("should not write to the device when the request expires during the reads before it", async () => {
    const { enrollment, session, steps, request, possibleCommits, marks, sdk } = setup();
    possibleCommits.mark.mockImplementationOnce(async commit => {
      marks.set(markKey(commit), commit);
      jest.spyOn(Date, "now").mockReturnValue(Date.parse(request.expiresAt));
    });

    await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
      AgentRequestExpiredError,
    );
    expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
    expect(marks.size).toBe(0);
  });

  it("should only clean up on a retry once the agent acknowledged the completion", async () => {
    const { enrollment, session, steps, channel, possibleCommits } = setup();
    await enrollment.runDeviceSteps(session, steps);
    possibleCommits.forget.mockRejectedValueOnce(new Error("storage full"));

    await expect(enrollment.deliver()).rejects.toThrow("storage full");
    await enrollment.deliver();

    expect(channel.deliver).toHaveBeenCalledTimes(1);
    expect(possibleCommits.forget).toHaveBeenCalledTimes(2);
  });

  it("should send the same completion when the relay delivery is retried", async () => {
    const { enrollment, session, steps, channel } = setup();
    await enrollment.runDeviceSteps(session, steps);
    channel.deliver.mockRejectedValueOnce(new Error("relay down"));

    await expect(enrollment.deliver()).rejects.toThrow("relay down");
    await expect(
      enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
    ).rejects.toBeInstanceOf(AgentCompletionStartedError);
    await enrollment.deliver();

    expect(channel.deliver.mock.calls[1]?.[0]).toBe(channel.deliver.mock.calls[0]?.[0]);
  });

  it("should keep refusing the device steps when an overlapping rejection fails", async () => {
    const { enrollment, session, steps, possibleCommits, channel, sdk } = setup();
    const ack = deferred<void>();
    channel.reject.mockReturnValueOnce(ack.promise);
    possibleCommits.has
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error("storage unavailable"));

    const first = enrollment.reject({ app18: "missing" });
    const second = enrollment.reject({ app18: "missing" }).catch((error: unknown) => error);
    await new Promise(resolve => setTimeout(resolve, 0));

    await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
      AgentEnrollmentRejectedError,
    );
    ack.resolve();
    await expect(second).resolves.toBeUndefined();
    await first;
    expect(channel.reject).toHaveBeenCalledTimes(1);
    expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should keep refusing the device steps when a retried rejection fails reading the marks", async () => {
    const { enrollment, session, steps, possibleCommits, channel } = setup();
    channel.reject.mockRejectedValueOnce(new Error("socket closed"));
    await expect(enrollment.reject({ app18: "missing" })).rejects.toThrow("socket closed");
    possibleCommits.has.mockRejectedValueOnce(new Error("storage unavailable"));

    await expect(enrollment.reject({ app18: "missing" })).rejects.toThrow("storage unavailable");

    await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
      AgentEnrollmentRejectedError,
    );
  });

  it("should keep an earlier mark when a recovery targets another trustchain", async () => {
    const { enrollment, session, steps, marks, request, sdk, channel } = setup(
      recoveryRequest("root-9"),
    );
    const earlier = {
      signature: request.signature,
      agentKey: request.publicKey,
      expiresAt: request.expiresAt,
      trustchainId: "root-9",
    };
    marks.set(markKey(earlier), earlier);

    await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
      AgentRecoveryTrustchainMismatchError,
    );

    expect(marks.has(markKey(earlier))).toBe(true);
    expect(sdk.restoreTrustchain).not.toHaveBeenCalled();
    await expect(enrollment.reject({ app18: "missing" })).rejects.toBeInstanceOf(
      AgentEnrollmentCommittedError,
    );
    expect(channel.reject).not.toHaveBeenCalled();
  });
});
