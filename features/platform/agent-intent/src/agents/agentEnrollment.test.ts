import type {
  Trustchain,
  TrustchainDeviceCallbacks,
  TrustchainMember,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import {
  AGENT_OBJECT_PATH,
  agentStream,
  createAgentSession,
  createPossibleCommitStore,
  deferred,
} from "../__tests__/agentTestKit";
import { enrollmentRequest, recoveryRequest } from "../__tests__/agentLinkKit";
import { namedError } from "../__tests__/identityTestKit";
import {
  AgentAccessPendingError,
  AgentAccountAccessIncompleteError,
  AgentAccountAccessPossibleError,
  AgentCompletionStartedError,
  AgentDeviceStepExpiredError,
  AgentDeviceStepsMissingError,
  AgentDeviceStepsRunningError,
  AgentApp18AccessLostError,
  AgentDescriptionUnsupportedError,
  AgentEnrollmentClosedError,
  AgentEnrollmentCommittedError,
  AgentEnrollmentInProgressError,
  AgentEnrollmentRejectedError,
  AgentEnvironmentMismatchError,
  AgentNameUnsupportedError,
  AgentRecoveryTrustchainMismatchError,
  AgentRelayError,
  AgentRequestExpiredError,
  AgentStreamNotListedError,
  App16ContextError,
  App18StreamRotatedError,
} from "../errors";
import { openAgentChannel } from "../internals/agentChannel";
import { DEVICE_STEP_WINDOW_MS } from "../internals/deviceStepWindow";
import { POSSIBLE_COMMIT_RETENTION_MS } from "../ports/agents";
import type { AgentLinkRequest } from "./agentLink";
import { createAgentEnrollment, type AgentEnrollment } from "./agentEnrollment";
import { removeAgentAccess } from "./agentRemoval";
import type { LedgerSyncContext } from "./agentAccess";

jest.mock("../internals/agentChannel", () => ({
  ...jest.requireActual("../internals/agentChannel"),
  openAgentChannel: jest.fn(),
}));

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

function setup(request: AgentLinkRequest = enrollmentRequest()) {
  const harness = createAgentSession();
  let writtenPath: string | undefined;
  harness.sdk.getStreams.mockImplementation(async (...[, , { pathPrefix }]) => {
    if (pathPrefix === "m/0'/16'/") return harness.app16Streams();
    return writtenPath === undefined
      ? []
      : [agentStream(writtenPath, [{ id: request.publicKey, name: request.name, permissions: 0 }])];
  });
  const createStream = (implementation: CreateStream) =>
    harness.sdk.createStreamWithDevice.mockImplementation(implementation);
  createStream(async (...[, , path]) => {
    writtenPath = path;
  });
  const { marks, possibleCommits } = createPossibleCommitStore();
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
  // The SDK's device writes go through the device, as `withHw` does: its callbacks frame the call.
  let reachesDevice = true;
  const throughDevice = async <T>(
    callbacks: TrustchainDeviceCallbacks | undefined,
    call: () => Promise<T>,
  ): Promise<T> => {
    if (!reachesDevice) return call();
    callbacks?.onStartRequestUserInteraction?.();
    try {
      return await call();
    } finally {
      callbacks?.onEndRequestUserInteraction?.();
    }
  };
  const { sdk } = harness;
  const session = {
    ...harness.session,
    sdk: {
      ...sdk,
      createStreamWithDevice: (...args: Parameters<typeof sdk.createStreamWithDevice>) =>
        throughDevice(args[4], () => sdk.createStreamWithDevice(...args)),
      addMemberToApplicationWithDevice: (
        ...args: Parameters<typeof sdk.addMemberToApplicationWithDevice>
      ) => throughDevice(args[3], () => sdk.addMemberToApplicationWithDevice(...args)),
    },
  };
  // An app restart: the open enrollment closes, and the link gets a new one over the same store.
  const reopen = async (previous: AgentEnrollment) => {
    previous.close();
    await new Promise(resolve => setTimeout(resolve, 0));
    return createAgentEnrollment(
      { store: harness.store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
      request,
    );
  };
  return {
    ...harness,
    reopen,
    session,
    /** The next device calls fail or return before the device is asked anything. */
    failBeforeDevice: () => {
      reachesDevice = false;
    },
    marks,
    possibleCommits,
    profiles,
    channel,
    enrollment,
    request,
    steps,
    createStream,
    writtenPath: () => {
      if (writtenPath === undefined) throw new Error("The device wrote no stream");
      return writtenPath;
    },
  };
}

const membership = () => ({
  hasMember: jest.fn<Promise<boolean | undefined>, [string]>().mockResolvedValue(false),
  removeMember: jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined),
});

const deliveredPayload = (channel: { deliver: jest.Mock }) =>
  JSON.parse(String(channel.deliver.mock.calls[0]?.[0]));

describe("createAgentEnrollment", () => {
  it("should open the relay of the link's environment for this request", () => {
    const { request } = setup();

    expect(openAgentChannel).toHaveBeenCalledWith(request, "https://relay", undefined);
  });

  it("should refuse an expired request before opening its relay", () => {
    const { store, profiles, possibleCommits, request } = setup();
    const opened = jest.mocked(openAgentChannel).mock.calls.length;
    const expired = {
      ...request,
      publicKey: `02${"cd".repeat(32)}`,
      expiresAt: new Date(Date.now() - 1).toISOString(),
    };

    expect(() =>
      createAgentEnrollment(
        { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
        expired,
      ),
    ).toThrow(AgentRequestExpiredError);
    expect(openAgentChannel).toHaveBeenCalledTimes(opened);
  });

  it("should return the open enrollment of the same link after its request expired", () => {
    const { store, profiles, possibleCommits, request, enrollment } = setup();
    const now = jest.spyOn(Date, "now").mockReturnValue(Date.parse(request.expiresAt) + 1);
    try {
      expect(
        createAgentEnrollment(
          { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
          request,
        ),
      ).toBe(enrollment);
    } finally {
      now.mockRestore();
    }
  });

  it("should add the agent, share account access and deliver a version 2 completion", async () => {
    const { enrollment, session, steps, channel, sdk, marks, request, writtenPath } = setup();

    const result = await enrollment.runDeviceSteps(session, { ...steps, ledgerSync });
    await enrollment.deliver();

    expect(result).toMatchObject({
      app18: { trustchainId: "root-1", streamPath: writtenPath() },
      accountAccess: { applicationPath: "m/0'/16'/1'" },
    });
    expect(sdk.addMemberToApplicationWithDevice).toHaveBeenCalledTimes(1);
    expect(deliveredPayload(channel)).toMatchObject({ version: 2, agentPubkey: request.publicKey });
    expect([...marks.values()].some(mark => mark.accountAccess)).toBe(true);
  });

  it("should deliver a version 1 completion when the user keeps account access private", async () => {
    const { enrollment, session, steps, channel, sdk } = setup();

    await enrollment.runDeviceSteps(session, steps);
    await enrollment.deliver();

    expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
    expect(deliveredPayload(channel)).toMatchObject({ version: 1 });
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

      await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentDeviceStepsMissingError);
      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentAccountAccessPossibleError,
      );
      await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentDeviceStepsMissingError);
      expect(channel.deliver).not.toHaveBeenCalled();
    });

    it("should refuse a completion without account access after a restart while the agents list does not show the grant yet", async () => {
      const { enrollment, session, steps, sdk, reopen } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "response lost",
      );
      const afterRestart = await reopen(enrollment);

      await expect(
        afterRestart.runDeviceSteps(session, { ...steps, app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentAccountAccessPossibleError);
      expect(sdk.createStreamWithDevice).toHaveBeenCalledTimes(1);
    });

    it("should deliver without account access once the user refused sharing on the device", async () => {
      const { enrollment, session, steps, sdk, channel, marks } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "failure",
      );

      expect([...marks.values()].map(mark => mark.accountAccess)).toEqual([undefined]);
      await enrollment.runDeviceSteps(session, steps);
      await enrollment.deliver();

      expect(deliveredPayload(channel)).not.toHaveProperty("accountAccess");
    });

    it("should keep an earlier grant's mark when a retry is refused on the device", async () => {
      const { enrollment, session, steps, sdk, channel, marks } = setup();
      sdk.addMemberToApplicationWithDevice
        .mockRejectedValueOnce(new Error("response lost"))
        .mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "response lost",
      );

      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "failure",
      );

      expect([...marks.values()].some(mark => mark.accountAccess)).toBe(true);
      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentAccountAccessPossibleError,
      );
      await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentDeviceStepsMissingError);
      expect(channel.deliver).not.toHaveBeenCalled();
    });

    it("should refuse to deliver without account access after a restart while the started grant cannot be read", async () => {
      const {
        reopen,
        enrollment,
        session,
        steps,
        sdk,
        channel,
        possibleCommits,
        failBeforeDevice,
      } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "response lost",
      );
      const afterRestart = await reopen(enrollment);
      failBeforeDevice();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("offline"));
      await expect(afterRestart.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "offline",
      );
      possibleCommits.hasAccountAccessForAgent.mockRejectedValueOnce(new Error("store offline"));

      await expect(afterRestart.runDeviceSteps(session, steps)).rejects.toThrow("store offline");
      await expect(afterRestart.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentAccountAccessPossibleError,
      );
      await expect(afterRestart.deliver()).rejects.toBeInstanceOf(AgentDeviceStepsMissingError);
      expect(channel.deliver).not.toHaveBeenCalled();
    });

    it("should deliver without account access when flagging the grant failed before it started", async () => {
      const { enrollment, session, steps, sdk, channel, possibleCommits } = setup();
      possibleCommits.mark.mockImplementation(async commit => {
        if (commit.accountAccess) throw new Error("store full");
      });
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "store full",
      );

      await enrollment.runDeviceSteps(session, steps);
      await enrollment.deliver();

      expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
      expect(deliveredPayload(channel)).not.toHaveProperty("accountAccess");
    });

    it("should keep refusing a completion without account access while a refused grant's record could not be forgotten", async () => {
      const { enrollment, session, steps, sdk, channel, possibleCommits } = setup();
      possibleCommits.forget.mockRejectedValueOnce(new Error("store full"));
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "failure",
      );

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentAccountAccessPossibleError,
      );
      expect(channel.deliver).not.toHaveBeenCalled();
    });
  });

  describe("an agent whose account access the agents list reports", () => {
    it.each(["present", "unknown"] as const)(
      "should refuse to deliver without account access when its access is %s and sharing was refused",
      async app16 => {
        const { enrollment, session, steps, sdk, channel } = setup();
        sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(
          namedError("UserRefusedOnDevice"),
        );
        await expect(
          enrollment.runDeviceSteps(session, { ...steps, ledgerSync, app16 }),
        ).rejects.toThrow("failure");

        await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentDeviceStepsMissingError);
        await expect(
          enrollment.runDeviceSteps(session, { ...steps, app16 }),
        ).rejects.toBeInstanceOf(AgentAccountAccessPossibleError);
        expect(channel.deliver).not.toHaveBeenCalled();
      },
    );

    it("should deliver without account access once the agents list reports it missing", async () => {
      const { enrollment, session, steps, sdk, channel } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync, app16: "present" }),
      ).rejects.toThrow("failure");

      await enrollment.runDeviceSteps(session, steps);
      await enrollment.deliver();

      expect(deliveredPayload(channel)).not.toHaveProperty("accountAccess");
    });
  });

  describe("a grant started under another link of the same agent", () => {
    it("should refuse a completion without account access under a new link", async () => {
      const {
        enrollment,
        session,
        steps,
        sdk,
        channel,
        store,
        profiles,
        possibleCommits,
        request,
      } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "response lost",
      );
      // One enrollment per agent: the first link closes before the new one opens.
      enrollment.close();
      await new Promise(resolve => setTimeout(resolve, 0));
      const newLink = createAgentEnrollment(
        { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
        { ...request, signature: "another-signature" },
      );

      await expect(newLink.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentAccountAccessPossibleError,
      );
      expect(channel.deliver).not.toHaveBeenCalled();
    });

    it("should let the new link share account access again", async () => {
      const { enrollment, session, steps, sdk, store, profiles, possibleCommits, request } =
        setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "response lost",
      );
      // One enrollment per agent: the first link closes before the new one opens.
      enrollment.close();
      await new Promise(resolve => setTimeout(resolve, 0));
      const newLink = createAgentEnrollment(
        { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
        { ...request, signature: "another-signature" },
      );

      await expect(
        newLink.runDeviceSteps(session, { ...steps, ledgerSync }),
      ).resolves.toMatchObject({ accountAccess: { applicationPath: "m/0'/16'/1'" } });
      await expect(newLink.deliver()).resolves.toBeUndefined();
    });
  });

  describe("an invalid Ledger Sync context", () => {
    it.each([
      ["a path outside App-16", { applicationPath: "m/0'/18'/0'" }],
      ["another root", { rootId: "root-2" }],
      ["another environment", { environment: "staging" as const }],
    ])("should refuse a context with %s before any device step", async (_label, change) => {
      const { enrollment, session, steps, sdk, marks } = setup();

      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync: { ...ledgerSync, ...change } }),
      ).rejects.toBeInstanceOf(App16ContextError);
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
      expect(marks.size).toBe(0);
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

    it("should forget the mark when the step fails before the device write", async () => {
      const { enrollment, session, steps, marks, sdk } = setup();
      sdk.getStreams.mockRejectedValueOnce(new Error("offline"));

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow("offline");

      expect(marks.size).toBe(0);
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
    });

    it("should keep the mark when the write committed, its response was lost and the backend lists no stream yet", async () => {
      const { enrollment, session, steps, createStream, marks, channel } = setup();
      createStream(async (...[, , , , callbacks]) => {
        callbacks?.onEndRequestUserInteraction?.();
        throw new Error("response lost after signing");
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow(
        "response lost after signing",
      );

      expect(marks.size).toBe(1);
      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
      expect(channel.reject).not.toHaveBeenCalled();
    });

    it("should keep the mark of another trustchain when a retry on a new root is refused on the device", async () => {
      const { enrollment, session, steps, createStream, marks } = setup();
      createStream(async () => {
        throw new Error("offline");
      });
      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow("offline");
      createStream(async () => {
        throw namedError("UserRefusedOnDevice");
      });
      const onAnotherRoot = {
        ...steps,
        identity: {
          ...steps.identity,
          trustchain: { ...steps.identity.trustchain, rootId: "root-2" },
        },
      };

      await expect(enrollment.runDeviceSteps(session, onAnotherRoot)).rejects.toThrow("failure");

      expect([...marks.values()].map(mark => mark.trustchainId)).toEqual([
        steps.identity.trustchain.rootId,
      ]);
      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
    });

    it("should keep the mark when another wallet rotated the App-18 stream during the device write", async () => {
      const { enrollment, session, steps, sdk, identity, marks } = setup();
      sdk.restoreTrustchain
        .mockResolvedValueOnce(identity.trustchain)
        .mockResolvedValueOnce({ ...identity.trustchain, applicationPath: "m/0'/18'/1'" });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        App18StreamRotatedError,
      );

      expect([...marks.values()].map(mark => mark.streamPath)).toEqual([undefined]);
      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
    });

    it("should keep the mark when the device created the stream but the backend does not list it yet", async () => {
      const { enrollment, session, steps, createStream, marks } = setup();
      createStream(async () => undefined);

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentStreamNotListedError,
      );

      expect(marks.size).toBe(1);
      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
    });

    it("should keep the mark when a step after the device write fails and the backend does not list the stream yet", async () => {
      const { enrollment, session, steps, createStream, sdk, marks } = setup();
      createStream(async () => {
        sdk.getStreams.mockRejectedValueOnce(new Error("offline"));
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow("offline");

      expect(marks.size).toBe(1);
      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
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

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow("failure");

      expect(marks.size).toBe(1);
      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
    });

    it("should report the device step's failure when forgetting its record throws before returning a promise", async () => {
      const { enrollment, session, steps, createStream, possibleCommits } = setup();
      createStream(async () => {
        throw namedError("UserRefusedOnDevice");
      });
      possibleCommits.forget.mockImplementationOnce(() => {
        throw new Error("store");
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow("failure");
    });

    it("should start no device prompt when the user left during the SDK's own reads", async () => {
      const { enrollment, session, steps, sdk, marks } = setup();
      const appPromptStarted = jest.fn();
      // The SDK fetches the trustchain inside the call, before it asks the device.
      const readsThenAsks = {
        ...session,
        callbacks: { onStartRequestUserInteraction: appPromptStarted },
        sdk: {
          ...session.sdk,
          createStreamWithDevice: async (
            ...args: Parameters<typeof sdk.createStreamWithDevice>
          ): Promise<void> => {
            enrollment.close();
            args[4]?.onStartRequestUserInteraction?.();
            await sdk.createStreamWithDevice(...args);
          },
        },
      };

      await expect(enrollment.runDeviceSteps(readsThenAsks, steps)).rejects.toBeInstanceOf(
        AgentEnrollmentClosedError,
      );
      expect(appPromptStarted).not.toHaveBeenCalled();
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
      expect(marks.size).toBe(0);
    });

    it("should keep no record when the user left between the device login and the write prompt", async () => {
      const { enrollment, session, steps, sdk, marks } = setup();
      const loginThenAsks = {
        ...session,
        sdk: {
          ...session.sdk,
          createStreamWithDevice: async (
            ...args: Parameters<typeof sdk.createStreamWithDevice>
          ): Promise<void> => {
            const callbacks = args[4];
            callbacks?.onStartRequestUserInteraction?.();
            callbacks?.onEndRequestUserInteraction?.();
            enrollment.close();
            callbacks?.onStartRequestUserInteraction?.();
            await sdk.createStreamWithDevice(...args);
          },
        },
      };

      await expect(enrollment.runDeviceSteps(loginThenAsks, steps)).rejects.toBeInstanceOf(
        AgentEnrollmentClosedError,
      );
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
      expect(marks.size).toBe(0);
    });
  });

  describe("reject", () => {
    it("should reject a request nothing was committed for", async () => {
      const { enrollment, channel } = setup();

      await enrollment.reject({ app18: "missing", app16: "missing" });

      expect(channel.reject).toHaveBeenCalledTimes(1);
    });

    it.each(["present", "unknown"] as const)(
      "should refuse when the agent's App-18 access is %s",
      async app18 => {
        const { enrollment, channel } = setup();

        await expect(enrollment.reject({ app18, app16: "missing" })).rejects.toBeInstanceOf(
          AgentEnrollmentCommittedError,
        );
        expect(channel.reject).not.toHaveBeenCalled();
      },
    );

    it("should refuse when an earlier request of the same agent may have committed", async () => {
      const { enrollment, possibleCommits, request } = setup();
      await possibleCommits.mark({
        attempt: "earlier-link/1",
        signature: "earlier-link",
        agentKey: request.publicKey,
        trustchainId: "root-1",
        keepUntil: "2099-01-01T00:00:00.000Z",
      });

      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
    });

    it("should refuse while the device steps run, before their mark is written", async () => {
      const { enrollment, session, steps, channel, possibleCommits, marks } = setup();
      const markWritten = deferred<undefined>();
      possibleCommits.mark.mockImplementationOnce(async commit => {
        await markWritten.promise;
        marks.set(commit.attempt, commit);
        return undefined;
      });

      const running = enrollment.runDeviceSteps(session, steps);

      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
      markWritten.resolve(undefined);
      await running;
      expect(channel.reject).not.toHaveBeenCalled();
    });

    it("should refuse the device steps once a rejection started", async () => {
      const { enrollment, session, steps, possibleCommits, sdk, channel } = setup();
      const marksRead = deferred<boolean>();
      possibleCommits.hasForAgent.mockImplementationOnce(() => marksRead.promise);

      const rejecting = enrollment.reject({ app18: "missing", app16: "missing" });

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
      possibleCommits.hasForAgent.mockRejectedValueOnce(new Error("storage unavailable"));

      await expect(enrollment.reject({ app18: "missing", app16: "missing" })).rejects.toThrow(
        "storage unavailable",
      );

      await expect(enrollment.runDeviceSteps(session, steps)).resolves.toBeDefined();
      expect(channel.reject).not.toHaveBeenCalled();
    });

    it("should keep refusing the device steps after a rejection the relay may have sent", async () => {
      const { enrollment, session, steps, channel, sdk } = setup();
      channel.reject.mockRejectedValueOnce(new Error("socket closed"));

      await expect(enrollment.reject({ app18: "missing", app16: "missing" })).rejects.toThrow(
        "socket closed",
      );

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentEnrollmentRejectedError,
      );
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
    });

    it("should allow the device steps after a refused rejection", async () => {
      const { enrollment, session, steps } = setup();

      await expect(
        enrollment.reject({ app18: "present", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);

      await expect(enrollment.runDeviceSteps(session, steps)).resolves.toBeDefined();
    });

    it("should refuse after the device steps succeeded", async () => {
      const { enrollment, session, steps } = setup();

      await enrollment.runDeviceSteps(session, steps);

      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
    });
  });

  describe("saveProfile", () => {
    it("should create the profile of an enrolled agent with its avatar", async () => {
      const { enrollment, profiles, request, session, steps } = setup();
      await enrollment.runDeviceSteps(session, steps);

      await enrollment.saveProfile({ iconRef: "icon-1" });

      expect(profiles.create).toHaveBeenCalledWith(request.publicKey, {
        name: request.name,
        description: request.description,
        source: request.source,
        iconRef: "icon-1",
      });
      expect(profiles.update).not.toHaveBeenCalled();
    });

    it("should update the profile of a recovered agent", async () => {
      const { enrollment, profiles, session, steps } = setup(recoveryRequest("root-1"));
      await enrollment.runDeviceSteps(session, steps);

      await enrollment.saveProfile();

      expect(profiles.update).toHaveBeenCalledTimes(1);
      expect(profiles.create).not.toHaveBeenCalled();
    });

    it("should create the profile of a recovered agent whose profile was deleted", async () => {
      const { enrollment, profiles, session, steps } = setup(recoveryRequest("root-1"));
      await enrollment.runDeviceSteps(session, steps);
      profiles.update.mockResolvedValue("missing");

      await enrollment.saveProfile();

      expect(profiles.create).toHaveBeenCalledTimes(1);
    });

    it("should update the profile a create whose response was lost left", async () => {
      const { enrollment, profiles, session, steps } = setup();
      await enrollment.runDeviceSteps(session, steps);
      profiles.create.mockRejectedValueOnce(new Error("conflict"));

      await enrollment.saveProfile();

      expect(profiles.update).toHaveBeenCalledTimes(1);
    });

    it("should report the create's failure when no profile was left to update", async () => {
      const { enrollment, profiles, session, steps } = setup();
      await enrollment.runDeviceSteps(session, steps);
      profiles.create.mockRejectedValueOnce(new Error("bad request"));
      profiles.update.mockResolvedValue("missing");

      await expect(enrollment.saveProfile()).rejects.toThrow("bad request");
    });
  });

  describe("a name the user confirmed", () => {
    const writtenNames = (sdk: ReturnType<typeof setup>["sdk"]) => ({
      app18: sdk.createStreamWithDevice.mock.calls.map(call => call[3].name),
      app16: sdk.addMemberToApplicationWithDevice.mock.calls.map(call => call[2].name),
    });

    it("should save it on the device and in the profile, and keep the signed link for the agent", async () => {
      const { enrollment, session, steps, sdk, profiles, channel, request } = setup();
      const signedName = request.name;

      const result = await enrollment.runDeviceSteps(session, {
        ...steps,
        ledgerSync,
        name: "Rebalancer",
      });
      await enrollment.saveProfile({ iconRef: "icon-1", description: "Rebalances weekly." });
      await enrollment.deliver();

      expect(result.name).toBe("Rebalancer");
      expect(writtenNames(sdk)).toEqual({ app18: ["Rebalancer"], app16: ["Rebalancer"] });
      expect(profiles.create).toHaveBeenCalledWith(request.publicKey, {
        name: "Rebalancer",
        description: "Rebalances weekly.",
        source: request.source,
        iconRef: "icon-1",
      });
      expect(enrollment.request.name).toBe(signedName);
      expect(channel.deliver).toHaveBeenCalledTimes(1);
    });

    it("should keep the name an account access grant may have written when a retry brings another", async () => {
      const { enrollment, session, steps, sdk, profiles } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync, name: "First" }),
      ).rejects.toThrow("response lost");

      const result = await enrollment.runDeviceSteps(session, {
        ...steps,
        ledgerSync,
        name: "Second",
      });
      await enrollment.saveProfile();

      expect(result.name).toBe("First");
      expect(writtenNames(sdk)).toEqual({ app18: ["First"], app16: ["First", "First"] });
      expect(profiles.create).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ name: "First" }),
      );
    });

    it("should keep the name an App-18 write may have saved when its response was lost", async () => {
      const { enrollment, session, steps, sdk } = setup();
      sdk.createStreamWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, name: "First" })).rejects.toThrow(
        "response lost",
      );
      expect(enrollment.fixedName()).toBe("First");

      await enrollment.runDeviceSteps(session, { ...steps, name: "Second" });

      expect(writtenNames(sdk).app18).toEqual(["First", "First"]);
    });

    it("should take a new name after the device was refused, which wrote nothing", async () => {
      const { enrollment, session, steps, sdk } = setup();
      sdk.createStreamWithDevice.mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
      await expect(
        enrollment.runDeviceSteps(session, { ...steps, name: "First" }),
      ).rejects.toMatchObject({ name: "UserRefusedOnDevice" });
      expect(enrollment.fixedName()).toBeUndefined();

      const result = await enrollment.runDeviceSteps(session, { ...steps, name: "Second" });

      expect(result.name).toBe("Second");
      expect(writtenNames(sdk).app18).toEqual(["First", "Second"]);
    });

    it("should keep the name App-18 wrote when account access is refused after it", async () => {
      const { enrollment, session, steps, sdk } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync, name: "First" }),
      ).rejects.toMatchObject({ name: "UserRefusedOnDevice" });
      expect(enrollment.fixedName()).toBe("First");

      const result = await enrollment.runDeviceSteps(session, {
        ...steps,
        ledgerSync,
        name: "Second",
      });

      expect(result.name).toBe("First");
      expect(writtenNames(sdk)).toEqual({ app18: ["First"], app16: ["First", "First"] });
    });

    it("should keep the name a grant may have written when App-18 already held the agent", async () => {
      const { enrollment, session, steps, sdk, reopen } = setup();
      await enrollment.runDeviceSteps(session, { ...steps, name: "First" });
      const reopened = await reopen(enrollment);
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(
        reopened.runDeviceSteps(session, { ...steps, ledgerSync, name: "Second" }),
      ).rejects.toThrow("response lost");
      expect(reopened.fixedName()).toBe("Second");

      const result = await reopened.runDeviceSteps(session, {
        ...steps,
        ledgerSync,
        name: "Third",
      });

      expect(result.name).toBe("Second");
      expect(writtenNames(sdk)).toEqual({ app18: ["First"], app16: ["Second", "Second"] });
    });

    it("should keep the name a grant wrote when the check after it failed", async () => {
      const { enrollment, session, steps, sdk, reopen } = setup();
      await enrollment.runDeviceSteps(session, { ...steps, name: "First" });
      const reopened = await reopen(enrollment);
      sdk.addMemberToApplicationWithDevice.mockImplementationOnce(async () => {
        sdk.restoreTrustchain.mockRejectedValueOnce(new Error("offline"));
        return "m/0'/16'/1'";
      });
      await expect(
        reopened.runDeviceSteps(session, { ...steps, ledgerSync, name: "Second" }),
      ).rejects.toThrow("offline");
      expect(reopened.fixedName()).toBe("Second");

      const result = await reopened.runDeviceSteps(session, {
        ...steps,
        ledgerSync,
        name: "Third",
      });

      expect(result.name).toBe("Second");
    });

    it("should take a new name after a failed run that found the agent in App-18 and Ledger Sync", async () => {
      const { enrollment, session, steps, sdk, profiles, reopen } = setup();
      await enrollment.runDeviceSteps(session, { ...steps, ledgerSync, name: "First" });
      const reopened = await reopen(enrollment);
      // The device is still asked to log in, although the SDK then skips the member it holds.
      sdk.addMemberToApplicationWithDevice.mockImplementationOnce(async () => {
        sdk.restoreTrustchain.mockRejectedValueOnce(new Error("offline"));
        return "m/0'/16'/1'";
      });
      await expect(
        reopened.runDeviceSteps(session, { ...steps, ledgerSync, name: "Second" }),
      ).rejects.toThrow("offline");
      expect(reopened.fixedName()).toBeUndefined();

      const result = await reopened.runDeviceSteps(session, {
        ...steps,
        ledgerSync,
        name: "Third",
      });
      await reopened.saveProfile();

      expect(result.name).toBe("Third");
      expect(profiles.create).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ name: "Third" }),
      );
    });

    it("should go back to the link's name on a run without one, after a refused run with another", async () => {
      const { enrollment, session, steps, sdk, request } = setup();
      sdk.createStreamWithDevice.mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
      await expect(
        enrollment.runDeviceSteps(session, { ...steps, name: "Edited" }),
      ).rejects.toMatchObject({ name: "UserRefusedOnDevice" });

      const result = await enrollment.runDeviceSteps(session, steps);

      expect(result.name).toBe(request.name);
      expect(writtenNames(sdk).app18).toEqual(["Edited", request.name]);
    });

    it("should take a new name when App-18 already held the agent and account access was refused", async () => {
      const { enrollment, session, steps, sdk, reopen } = setup();
      await enrollment.runDeviceSteps(session, { ...steps, name: "First" });
      const reopened = await reopen(enrollment);
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
      await expect(
        reopened.runDeviceSteps(session, { ...steps, ledgerSync, name: "Second" }),
      ).rejects.toMatchObject({ name: "UserRefusedOnDevice" });
      expect(reopened.fixedName()).toBeUndefined();

      await reopened.runDeviceSteps(session, { ...steps, ledgerSync, name: "Third" });

      // The reused App-18 stream keeps the member it holds; only the new grant takes the new name.
      expect(writtenNames(sdk)).toEqual({ app18: ["First"], app16: ["Second", "Third"] });
    });

    it.each([
      ["an empty name", "", "nothing-visible"],
      ["a name with nothing visible", "\u200B", "nothing-visible"],
      ["a name on two lines", "Rebal\nancer", "control-characters"],
      ["half an emoji", "Bot \uD83D", "malformed"],
      ["81 characters", "x".repeat(81), "too-long"],
      ["211 bytes or more", "日".repeat(71), "too-long"],
    ])("should refuse %s before any device step", async (_case, name, problem) => {
      const { enrollment, session, steps, sdk, marks } = setup();

      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync, name }),
      ).rejects.toMatchObject({ name: "AgentNameUnsupportedError", problem });
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
      expect(marks.size).toBe(0);
    });

    it("should take a valid name after refusing one, even once App-18 holds the agent", async () => {
      const { enrollment, session, steps, sdk, reopen } = setup();
      await enrollment.runDeviceSteps(session, steps);
      const reopened = await reopen(enrollment);
      await expect(
        reopened.runDeviceSteps(session, { ...steps, ledgerSync, name: "日".repeat(71) }),
      ).rejects.toBeInstanceOf(AgentNameUnsupportedError);

      await reopened.runDeviceSteps(session, { ...steps, ledgerSync, name: "Short" });

      expect(writtenNames(sdk).app16).toEqual(["Short"]);
    });

    it("should update a recovered agent's profile with the name the user confirmed", async () => {
      const { enrollment, session, steps, profiles } = setup(recoveryRequest("root-1"));

      await enrollment.runDeviceSteps(session, { ...steps, name: "Rebalancer" });
      await enrollment.saveProfile();

      expect(profiles.update).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ name: "Rebalancer" }),
      );
    });

    it.each([
      ["an empty description", " "],
      ["one longer than 280 characters", "x".repeat(281)],
      ["one with a NUL", "Rebalances\u0000weekly."],
      ["one with half an emoji", "Rebalances \uD83D"],
    ])("should refuse %s before saving the profile", async (_case, description) => {
      const { enrollment, session, steps, profiles } = setup();
      await enrollment.runDeviceSteps(session, steps);

      await expect(enrollment.saveProfile({ description })).rejects.toBeInstanceOf(
        AgentDescriptionUnsupportedError,
      );
      expect(profiles.create).not.toHaveBeenCalled();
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

    await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentDeviceStepsMissingError);
    expect(channel.deliver).not.toHaveBeenCalled();
  });

  it("should not deliver while the device steps run", async () => {
    const { enrollment, session, steps, channel } = setup();
    await enrollment.runDeviceSteps(session, steps);
    const sharing = enrollment.runDeviceSteps(session, { ...steps, ledgerSync });

    await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentDeviceStepsRunningError);
    await sharing;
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

  it("should not grant account access when the request expires while the grant mark is written", async () => {
    const { enrollment, session, steps, request, possibleCommits, marks, sdk } = setup();
    await enrollment.runDeviceSteps(session, steps);
    possibleCommits.mark.mockImplementationOnce(async commit => {
      marks.set(commit.attempt, commit);
      jest.spyOn(Date, "now").mockReturnValue(Date.parse(request.expiresAt) + 1);
    });

    await expect(
      enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
    ).rejects.toBeInstanceOf(AgentRequestExpiredError);
    expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
  });

  it("should not write to the device when the request expires during the reads before it", async () => {
    const { enrollment, session, steps, request, possibleCommits, marks, sdk } = setup();
    possibleCommits.mark.mockImplementationOnce(async commit => {
      marks.set(commit.attempt, commit);
      jest.spyOn(Date, "now").mockReturnValue(Date.parse(request.expiresAt));
    });

    await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
      AgentRequestExpiredError,
    );
    expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
    expect(sdk.restoreTrustchain).not.toHaveBeenCalled();
    expect(marks.size).toBe(0);
  });

  it("should not deliver again on a retry once the agent acknowledged the completion", async () => {
    const { enrollment, session, steps, channel, possibleCommits } = setup();
    await enrollment.runDeviceSteps(session, steps);

    await enrollment.deliver();
    await enrollment.deliver();

    expect(channel.deliver).toHaveBeenCalledTimes(1);
    expect(possibleCommits.forget).not.toHaveBeenCalled();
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
    possibleCommits.hasForAgent
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error("storage unavailable"));

    const first = enrollment.reject({ app18: "missing", app16: "missing" });
    const second = enrollment
      .reject({ app18: "missing", app16: "missing" })
      .catch((error: unknown) => error);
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
    await expect(enrollment.reject({ app18: "missing", app16: "missing" })).rejects.toThrow(
      "socket closed",
    );
    possibleCommits.hasForAgent.mockRejectedValueOnce(new Error("storage unavailable"));

    await expect(enrollment.reject({ app18: "missing", app16: "missing" })).rejects.toThrow(
      "storage unavailable",
    );

    await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
      AgentEnrollmentRejectedError,
    );
  });

  it("should keep an earlier mark when a recovery targets another trustchain", async () => {
    const { enrollment, session, steps, marks, request, sdk, channel } = setup(
      recoveryRequest("root-9"),
    );
    const earlier = {
      attempt: `${request.signature}/earlier`,
      signature: request.signature,
      agentKey: request.publicKey,
      trustchainId: "root-9",
      keepUntil: "2099-01-01T00:00:00.000Z",
    };
    marks.set(earlier.attempt, earlier);

    await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
      AgentRecoveryTrustchainMismatchError,
    );

    expect(marks.has(earlier.attempt)).toBe(true);
    expect(sdk.restoreTrustchain).not.toHaveBeenCalled();
    await expect(enrollment.reject({ app18: "missing", app16: "missing" })).rejects.toBeInstanceOf(
      AgentEnrollmentCommittedError,
    );
    expect(channel.reject).not.toHaveBeenCalled();
  });
});

const expire = (request: AgentLinkRequest, beforeExpiryMs = 0) =>
  jest.spyOn(Date, "now").mockReturnValue(Date.parse(request.expiresAt) - beforeExpiryMs);

describe("createAgentEnrollment audit fixes", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("an approval on the device near or after the expiry", () => {
    it.each([
      ["after the expiry", 0],
      ["too close to the expiry for the completion to reach the agent", 1_000],
    ])("should stop the App-18 write approved %s", async (_label, beforeExpiryMs) => {
      const { enrollment, session, steps, request, createStream, failBeforeDevice, marks } =
        setup();
      failBeforeDevice();
      const send = jest.fn();
      createStream(async (...[, , , , callbacks]) => {
        callbacks?.onStartRequestUserInteraction?.();
        expire(request, beforeExpiryMs);
        callbacks?.onEndRequestUserInteraction?.();
        send();
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentRequestExpiredError,
      );
      expect(send).not.toHaveBeenCalled();
      // Stopped before anything was sent, so nothing committed.
      expect(marks.size).toBe(0);
    });

    it("should stop the Ledger Sync grant approved after the expiry, and clear its flag", async () => {
      const { enrollment, session, steps, request, sdk, failBeforeDevice, marks } = setup();
      await enrollment.runDeviceSteps(session, steps);
      failBeforeDevice();
      const send = jest.fn();
      sdk.addMemberToApplicationWithDevice.mockImplementationOnce(async (...[, , , callbacks]) => {
        callbacks?.onStartRequestUserInteraction?.();
        expire(request);
        callbacks?.onEndRequestUserInteraction?.();
        send();
        return "m/0'/16'/1'";
      });

      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
      ).rejects.toBeInstanceOf(AgentRequestExpiredError);
      expect(send).not.toHaveBeenCalled();
      expect([...marks.values()].map(mark => mark.accountAccess)).toEqual([undefined]);
    });

    it("should keep the mark of a refusal stopped by the expiry only as long as nothing was sent", async () => {
      const { enrollment, session, steps, request, createStream, failBeforeDevice, marks } =
        setup();
      failBeforeDevice();
      createStream(async (...[, , , , callbacks]) => {
        callbacks?.onStartRequestUserInteraction?.();
        expire(request);
        try {
          throw namedError("UserRefusedOnDevice");
        } finally {
          callbacks?.onEndRequestUserInteraction?.();
        }
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentRequestExpiredError,
      );
      expect(marks.size).toBe(0);
    });

    it("should write no grant flag once the request expired", async () => {
      const { enrollment, session, steps, request, marks } = setup();
      await enrollment.runDeviceSteps(session, steps);
      expire(request);

      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
      ).rejects.toBeInstanceOf(AgentRequestExpiredError);
      expect([...marks.values()].map(mark => mark.accountAccess)).toEqual([undefined]);
    });
  });

  describe("a failure before the device was asked anything", () => {
    it("should let the user reject after the App-18 step failed before the device", async () => {
      const { enrollment, session, steps, createStream, failBeforeDevice, marks, channel } =
        setup();
      failBeforeDevice();
      createStream(async () => {
        throw new Error("trustchain read failed");
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow(
        "trustchain read failed",
      );
      expect(marks.size).toBe(0);
      await enrollment.reject({ app18: "missing", app16: "missing" });
      expect(channel.reject).toHaveBeenCalledTimes(1);
    });

    it("should let the user deliver without account access after the grant failed before the device", async () => {
      const { enrollment, session, steps, sdk, failBeforeDevice, channel } = setup();
      await enrollment.runDeviceSteps(session, steps);
      failBeforeDevice();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(namedError("TrustchainEjected"));
      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
      ).rejects.toMatchObject({ name: "TrustchainEjected" });

      await enrollment.runDeviceSteps(session, steps);
      await enrollment.deliver();

      expect(deliveredPayload(channel)).not.toHaveProperty("accountAccess");
    });

    it("should pass the device refusal on when forgetting the mark fails", async () => {
      const { enrollment, session, steps, createStream, possibleCommits } = setup();
      createStream(async () => {
        throw namedError("UserRefusedOnDevice");
      });
      possibleCommits.forget.mockRejectedValueOnce(new Error("storage full"));

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toMatchObject({
        name: "UserRefusedOnDevice",
      });
    });
  });

  describe("after a delivery", () => {
    it("should keep refusing a completion without access under a new link while the grant may not be listed", async () => {
      const { enrollment, session, steps, store, profiles, possibleCommits, request } = setup();
      await enrollment.runDeviceSteps(session, { ...steps, ledgerSync });
      await enrollment.deliver();
      // One enrollment per agent: the first link closes before the new one opens.
      enrollment.close();
      await new Promise(resolve => setTimeout(resolve, 0));
      const newLink = createAgentEnrollment(
        { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
        { ...request, signature: "another-signature" },
      );

      await expect(newLink.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentAccountAccessPossibleError,
      );
    });

    it("should refuse to reject a new link of the agent while its access may not be listed", async () => {
      const { enrollment, session, steps, store, profiles, possibleCommits, request, channel } =
        setup();
      await enrollment.runDeviceSteps(session, steps);
      await enrollment.deliver();
      // One enrollment per agent: the first link closes before the new one opens.
      enrollment.close();
      await new Promise(resolve => setTimeout(resolve, 0));
      const newLink = createAgentEnrollment(
        { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
        { ...request, signature: "another-signature" },
      );

      await expect(newLink.reject({ app18: "missing", app16: "missing" })).rejects.toBeInstanceOf(
        AgentEnrollmentCommittedError,
      );
      expect(channel.reject).not.toHaveBeenCalled();
    });
  });

  describe("a rejection of an agent the agents list shows with account access", () => {
    it.each([
      ["an enrollment", enrollmentRequest()],
      ["a recovery", recoveryRequest()],
    ])("should be refused for %s", async (_label, request) => {
      const { enrollment, channel } = setup(request);

      await expect(
        enrollment.reject({ app18: "missing", app16: "present" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
      expect(channel.reject).not.toHaveBeenCalled();
    });

    it("should be refused when the agents list cannot tell", async () => {
      const { enrollment } = setup();

      await expect(
        enrollment.reject({ app18: "missing", app16: "unknown" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
    });
  });

  describe("the time a mark is kept", () => {
    it("should keep the open record until past the expiry when it comes before the step's window", async () => {
      const { enrollment, session, steps, possibleCommits, request } = setup();
      expire(request, 5 * 60 * 1000);

      await enrollment.runDeviceSteps(session, steps);

      expect(possibleCommits.mark.mock.calls[0]?.[0].keepUntil).toBe(
        new Date(Date.parse(request.expiresAt) + POSSIBLE_COMMIT_RETENTION_MS).toISOString(),
      );
    });

    it("should record the attempt with the agent and the trustchain until past its window before the device step", async () => {
      const { enrollment, session, steps, possibleCommits, request } = setup();
      const now = Date.parse("2026-06-01T12:00:00.000Z");
      jest.spyOn(Date, "now").mockReturnValue(now);

      await enrollment.runDeviceSteps(session, steps);

      expect(possibleCommits.mark).toHaveBeenNthCalledWith(1, {
        attempt: expect.stringContaining(request.signature),
        signature: request.signature,
        agentKey: request.publicKey,
        trustchainId: steps.identity.trustchain.rootId,
        keepUntil: new Date(
          now + DEVICE_STEP_WINDOW_MS + POSSIBLE_COMMIT_RETENTION_MS,
        ).toISOString(),
      });
    });

    it("should not send a write the user approves after the step's window, whatever the expiry", async () => {
      const { enrollment, session, steps, createStream, marks } = setup();
      const now = Date.parse("2026-06-01T12:00:00.000Z");
      const clock = jest.spyOn(Date, "now").mockReturnValue(now);
      createStream(async () => {
        clock.mockReturnValue(now + DEVICE_STEP_WINDOW_MS);
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentDeviceStepExpiredError,
      );
      expect(marks.size).toBe(0);
    });

    it("should date a kept mark from the end of the step that may have committed", async () => {
      const { enrollment, session, steps, createStream, marks } = setup();
      const end = Date.parse("2026-06-01T12:00:00.000Z");
      createStream(async () => {
        jest.spyOn(Date, "now").mockReturnValue(end);
        throw new Error("response lost after signing");
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow(
        "response lost after signing",
      );

      expect([...marks.values()].map(mark => mark.keepUntil)).toEqual([
        new Date(end + POSSIBLE_COMMIT_RETENTION_MS).toISOString(),
      ]);
    });

    it("should keep an earlier grant flag when a later App-18 attempt fails and writes the mark again", async () => {
      const { enrollment, session, steps, sdk, marks, reopen } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "response lost",
      );
      const afterRestart = await reopen(enrollment);
      sdk.getStreams.mockRejectedValueOnce(new Error("listing down"));

      await expect(afterRestart.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "listing down",
      );

      expect(sdk.addMemberToApplicationWithDevice).toHaveBeenCalledTimes(1);
      expect([...marks.values()].some(mark => mark.accountAccess)).toBe(true);
    });

    it("should keep an earlier run's App-18 record when a run after a restart fails before the device", async () => {
      const { enrollment, session, steps, createStream, sdk, reopen } = setup();
      createStream(async () => {
        throw new Error("response lost after signing");
      });
      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow(
        "response lost after signing",
      );
      const second = await reopen(enrollment);
      sdk.getStreams.mockRejectedValueOnce(new Error("listing down"));
      await expect(second.runDeviceSteps(session, steps)).rejects.toThrow("listing down");

      const third = await reopen(second);

      await expect(third.reject({ app18: "missing", app16: "missing" })).rejects.toBeInstanceOf(
        AgentEnrollmentCommittedError,
      );
    });

    it("should keep an earlier run's grant record when a run after a restart is refused", async () => {
      const { enrollment, session, steps, sdk, reopen } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "response lost",
      );
      const second = await reopen(enrollment);
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
      await expect(second.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "failure",
      );

      const third = await reopen(second);

      await expect(third.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentAccountAccessPossibleError,
      );
    });

    it("should keep a long step's record past the retention when it stops before settling", async () => {
      const {
        enrollment,
        session,
        steps,
        createStream,
        store,
        profiles,
        possibleCommits,
        request,
      } = setup();
      createStream(async () => {
        // The app stops during a long device step, after the write and before it settles.
        jest.spyOn(Date, "now").mockReturnValue(Date.now() + POSSIBLE_COMMIT_RETENTION_MS + 60_000);
        return new Promise<void>(() => undefined);
      });
      void enrollment.runDeviceSteps(session, steps);
      await new Promise(resolve => setTimeout(resolve, 0));
      // A new process over the same storage: the step that never settled is gone with the old one.
      const afterRestart = createAgentEnrollment(
        { store, profiles, possibleCommits: { ...possibleCommits }, relayBaseUrl: "https://relay" },
        request,
      );

      expect(afterRestart).not.toBe(enrollment);
      await expect(
        afterRestart.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
    });

    it("should keep the open record when the step's end cannot be written", async () => {
      const { enrollment, session, steps, possibleCommits, channel, marks } = setup();
      const now = Date.parse("2026-06-01T12:00:00.000Z");
      jest.spyOn(Date, "now").mockReturnValue(now);
      possibleCommits.mark
        .mockImplementationOnce(possibleCommits.mark.getMockImplementation()!)
        .mockRejectedValueOnce(new Error("storage full"));

      await enrollment.runDeviceSteps(session, steps);

      expect([...marks.values()].map(mark => mark.keepUntil)).toEqual([
        new Date(now + DEVICE_STEP_WINDOW_MS + POSSIBLE_COMMIT_RETENTION_MS).toISOString(),
      ]);
      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
      expect(channel.reject).not.toHaveBeenCalled();
    });

    it("should keep refusing a rejection after a possible commit whose mark the store dropped", async () => {
      const { enrollment, session, steps, createStream, marks, channel } = setup();
      createStream(async () => {
        throw new Error("response lost after signing");
      });
      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow(
        "response lost after signing",
      );

      marks.clear();

      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentCommittedError);
      expect(channel.reject).not.toHaveBeenCalled();
    });
  });

  describe("the attempt records", () => {
    it("should keep the records of a closed enrollment when the next one runs in the same millisecond", async () => {
      const { enrollment, session, steps, sdk, reopen, failBeforeDevice } = setup();
      jest.spyOn(Date, "now").mockReturnValue(Date.parse("2026-06-01T12:00:00.000Z"));
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "response lost",
      );
      const afterRestart = await reopen(enrollment);
      failBeforeDevice();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("offline"));
      await expect(afterRestart.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "offline",
      );

      await expect(afterRestart.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentAccountAccessPossibleError,
      );
    });

    it("should give each attempt of a link its own record", async () => {
      const { enrollment, session, steps, sdk, possibleCommits } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("response lost"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "response lost",
      );
      await enrollment.runDeviceSteps(session, { ...steps, ledgerSync });

      const attempts = new Set(possibleCommits.mark.mock.calls.map(([commit]) => commit.attempt));
      expect(attempts.size).toBe(3);
    });
  });

  describe("a closed enrollment", () => {
    it("should start no device step and no rejection once closed", async () => {
      const { enrollment, session, steps, sdk, channel } = setup();

      enrollment.close();

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentEnrollmentClosedError,
      );
      await expect(
        enrollment.reject({ app18: "missing", app16: "missing" }),
      ).rejects.toBeInstanceOf(AgentEnrollmentClosedError);
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
      expect(channel.reject).not.toHaveBeenCalled();
    });

    it("should not ask for the account access grant once closed during the App-18 approval", async () => {
      const { enrollment, session, steps, sdk, createStream } = setup();
      const approved = deferred<undefined>();
      createStream(() => approved.promise);
      const running = enrollment.runDeviceSteps(session, { ...steps, ledgerSync });
      await new Promise(resolve => setTimeout(resolve, 0));

      enrollment.close();
      approved.resolve(undefined);

      await expect(running).rejects.toBeInstanceOf(AgentEnrollmentClosedError);
      expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
    });

    it("should not ask for the App-18 write once closed before it", async () => {
      const { enrollment, session, steps, sdk, possibleCommits } = setup();
      const marked = deferred<undefined>();
      possibleCommits.mark.mockImplementationOnce(() => marked.promise);
      const running = enrollment.runDeviceSteps(session, steps);

      enrollment.close();
      marked.resolve(undefined);

      await expect(running).rejects.toBeInstanceOf(AgentEnrollmentClosedError);
      expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
    });

    it("should refuse to connect, save the profile or deliver once closed", async () => {
      const { enrollment, session, steps, channel, profiles } = setup();
      await enrollment.runDeviceSteps(session, steps);

      enrollment.close();

      await expect(enrollment.connect()).rejects.toBeInstanceOf(AgentEnrollmentClosedError);
      await expect(enrollment.saveProfile()).rejects.toBeInstanceOf(AgentEnrollmentClosedError);
      await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentEnrollmentClosedError);
      expect(channel.connect).not.toHaveBeenCalled();
      expect(profiles.create).not.toHaveBeenCalled();
      expect(channel.deliver).not.toHaveBeenCalled();
    });
  });

  describe("a call running when the enrollment closes", () => {
    it("should not create the profile once closed during the recovery's update", async () => {
      const { enrollment, profiles, session, steps } = setup(recoveryRequest("root-1"));
      await enrollment.runDeviceSteps(session, steps);
      const updated = deferred<"updated" | "missing">();
      profiles.update.mockImplementationOnce(() => updated.promise);
      const saving = enrollment.saveProfile();

      enrollment.close();
      updated.resolve("missing");

      await expect(saving).rejects.toBeInstanceOf(AgentEnrollmentClosedError);
      expect(profiles.create).not.toHaveBeenCalled();
    });

    it("should not deliver once closed during the delivery checks", async () => {
      const { enrollment, session, steps, channel, possibleCommits } = setup();
      await enrollment.runDeviceSteps(session, steps);
      const checked = deferred<boolean>();
      possibleCommits.hasAccountAccessForAgent.mockImplementationOnce(() => checked.promise);
      const delivering = enrollment.deliver();

      enrollment.close();
      checked.resolve(false);

      await expect(delivering).rejects.toBeInstanceOf(AgentEnrollmentClosedError);
      expect(channel.deliver).not.toHaveBeenCalled();
    });

    it("should not reject once closed during the rejection checks", async () => {
      const { enrollment, channel, possibleCommits } = setup();
      const checked = deferred<boolean>();
      possibleCommits.hasForAgent.mockImplementationOnce(() => checked.promise);
      const rejecting = enrollment.reject({ app18: "missing", app16: "missing" });

      enrollment.close();
      checked.resolve(false);

      await expect(rejecting).rejects.toBeInstanceOf(AgentEnrollmentClosedError);
      expect(channel.reject).not.toHaveBeenCalled();
    });
  });

  describe("overlapping deliveries", () => {
    it("should share one delivery", async () => {
      const { enrollment, session, steps, channel } = setup();
      await enrollment.runDeviceSteps(session, steps);
      const acknowledged = deferred<undefined>();
      channel.deliver.mockImplementationOnce(() => acknowledged.promise);

      const first = enrollment.deliver();
      const second = enrollment.deliver();
      acknowledged.resolve(undefined);

      await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined]);
      expect(channel.deliver).toHaveBeenCalledTimes(1);
    });
  });

  describe("a link whose agent key is not lowercase", () => {
    it("should record and query the agent under its lowercase key", async () => {
      const lowercase = enrollmentRequest();
      const { enrollment, session, steps, possibleCommits, marks } = setup({
        ...lowercase,
        publicKey: lowercase.publicKey.toUpperCase(),
      });

      await enrollment.runDeviceSteps(session, { ...steps, ledgerSync });

      expect([...marks.values()].map(mark => mark.agentKey)).toEqual([
        lowercase.publicKey,
        lowercase.publicKey,
      ]);
      await expect(
        possibleCommits.hasAccountAccessForAgent(lowercase.publicKey, "root-1"),
      ).resolves.toBe(true);
    });
  });

  describe("the stream of an App-18 record", () => {
    it("should record the stream of a write it knows done", async () => {
      const { enrollment, session, steps, marks, writtenPath } = setup();

      await enrollment.runDeviceSteps(session, steps);

      expect([...marks.values()].map(mark => mark.streamPath)).toEqual([writtenPath()]);
    });

    it("should let a removal through for a listed stream, and refuse it for a lost response", async () => {
      const done = setup();
      await done.enrollment.runDeviceSteps(done.session, done.steps);
      const lost = setup(enrollmentRequest());
      lost.createStream(async () => {
        throw new Error("response lost");
      });
      await expect(lost.enrollment.runDeviceSteps(lost.session, lost.steps)).rejects.toThrow(
        "response lost",
      );

      await expect(
        done.possibleCommits.hasUnlistedStreamForAgent(done.request.publicKey, "root-1", [
          done.writtenPath(),
        ]),
      ).resolves.toBe(false);
      await expect(
        lost.possibleCommits.hasUnlistedStreamForAgent(lost.request.publicKey, "root-1", [
          done.writtenPath(),
        ]),
      ).resolves.toBe(true);
    });

    it("should record no stream for a write whose response was lost", async () => {
      const { enrollment, session, steps, marks, createStream } = setup();
      createStream(async () => {
        throw new Error("response lost");
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toThrow("response lost");

      expect([...marks.values()].map(mark => mark.streamPath)).toEqual([undefined]);
    });

    it("should keep the record unresolved when another stream of the agent is listed instead of the created one", async () => {
      const harness = setup();
      const { enrollment, session, steps, sdk, createStream, marks, request } = harness;
      const other = agentStream(`${AGENT_OBJECT_PATH}/1'`, [
        { id: request.publicKey, name: request.name, permissions: 0 },
      ]);
      createStream(async () => {
        sdk.getStreams.mockResolvedValue([other]);
      });

      await expect(enrollment.runDeviceSteps(session, steps)).rejects.toBeInstanceOf(
        AgentStreamNotListedError,
      );
      expect([...marks.values()].map(mark => mark.streamPath)).toEqual([undefined]);

      enrollment.close();
      const { store, identity, possibleCommits } = harness;
      await expect(
        removeAgentAccess(
          { store, session, app16: membership(), possibleCommits },
          { identity, agentPublicKey: request.publicKey },
        ),
      ).rejects.toBeInstanceOf(AgentAccessPendingError);
      expect(sdk.closeStreamWithDevice).not.toHaveBeenCalled();
      expect(marks.size).toBe(1);
    });
  });

  describe("one enrollment or removal per agent", () => {
    it("should refuse a removal of an agent whose enrollment is open", async () => {
      const { store, session, identity, possibleCommits, request } = setup();
      const app16 = membership();

      await expect(
        removeAgentAccess(
          { store, session, app16, possibleCommits },
          { identity, agentPublicKey: request.publicKey.toUpperCase() },
        ),
      ).rejects.toBeInstanceOf(AgentEnrollmentInProgressError);
      expect(app16.hasMember).not.toHaveBeenCalled();
    });

    it("should refuse a removal while a closed enrollment's grant runs, and allow it once it settled", async () => {
      const { enrollment, session, steps, sdk, store, identity, possibleCommits, request } =
        setup();
      const granted = deferred<string>();
      sdk.addMemberToApplicationWithDevice.mockImplementationOnce(() => granted.promise);
      const running = enrollment.runDeviceSteps(session, { ...steps, ledgerSync });
      while (sdk.addMemberToApplicationWithDevice.mock.calls.length === 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      enrollment.close();
      const remove = () =>
        removeAgentAccess(
          { store, session, app16: membership(), possibleCommits },
          { identity, agentPublicKey: request.publicKey },
        );

      await expect(remove()).rejects.toBeInstanceOf(AgentEnrollmentInProgressError);
      granted.resolve("m/0'/16'/1'");
      await running.catch(() => undefined);
      await new Promise(resolve => setTimeout(resolve, 0));

      await expect(remove()).rejects.not.toBeInstanceOf(AgentEnrollmentInProgressError);
    });

    it("should refuse a removal while a closed enrollment's delivery runs", async () => {
      const { enrollment, session, steps, channel, store, identity, possibleCommits, request } =
        setup();
      await enrollment.runDeviceSteps(session, steps);
      const acknowledged = deferred<undefined>();
      channel.deliver.mockImplementationOnce(() => acknowledged.promise);
      const delivering = enrollment.deliver();
      while (channel.deliver.mock.calls.length === 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      enrollment.close();

      await expect(
        removeAgentAccess(
          { store, session, app16: membership(), possibleCommits },
          { identity, agentPublicKey: request.publicKey },
        ),
      ).rejects.toBeInstanceOf(AgentEnrollmentInProgressError);
      acknowledged.resolve(undefined);
      await delivering;
    });

    it("should refuse an enrollment of an agent while its removal runs, and open it after", async () => {
      const { enrollment, store, session, identity, profiles, possibleCommits, request } = setup();
      enrollment.close();
      const app16 = membership();
      const read = deferred<boolean | undefined>();
      app16.hasMember.mockImplementationOnce(() => read.promise);
      const removal = removeAgentAccess(
        { store, session, app16, possibleCommits },
        { identity, agentPublicKey: request.publicKey },
      );
      const reopen = () =>
        createAgentEnrollment(
          { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
          request,
        );

      expect(reopen).toThrow(AgentEnrollmentInProgressError);
      read.resolve(undefined);
      await removal.catch(() => undefined);

      expect(reopen().request).toBe(request);
    });
  });

  describe("one enrollment per agent", () => {
    it("should refuse another link of an agent whose enrollment is open", () => {
      const { store, profiles, possibleCommits, request } = setup();

      expect(() =>
        createAgentEnrollment(
          { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
          { ...request, signature: "another-signature" },
        ),
      ).toThrow(AgentEnrollmentInProgressError);
    });

    it("should open another link of the agent once the first one closed and settled", async () => {
      const { enrollment, store, profiles, possibleCommits, request } = setup();
      enrollment.close();
      await new Promise(resolve => setTimeout(resolve, 0));

      const another = createAgentEnrollment(
        { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
        { ...request, signature: "another-signature" },
      );

      expect(another.request.signature).toBe("another-signature");
    });
  });

  describe("one enrollment per link", () => {
    it("should return the open enrollment of a link instead of starting a second one", () => {
      const { enrollment, store, profiles, possibleCommits, request } = setup();

      const channelsOpened = jest.mocked(openAgentChannel).mock.calls.length;

      const again = createAgentEnrollment(
        { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
        request,
      );

      expect(again).toBe(enrollment);
      expect(openAgentChannel).toHaveBeenCalledTimes(channelsOpened);
    });

    it("should start a new enrollment for the link only once the closed one's device steps settled", async () => {
      const {
        enrollment,
        session,
        steps,
        createStream,
        store,
        profiles,
        possibleCommits,
        request,
      } = setup();
      const reopenNow = () =>
        createAgentEnrollment(
          { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
          request,
        );
      const written = deferred<undefined>();
      createStream(() => written.promise);
      const running = enrollment.runDeviceSteps(session, steps);
      await new Promise(resolve => setTimeout(resolve, 0));

      enrollment.close();
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(reopenNow).toThrow(AgentEnrollmentInProgressError);

      written.resolve(undefined);
      await running.catch(() => undefined);
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(reopenNow()).not.toBe(enrollment);
    });

    it("should start a new enrollment for the link right after closing one that runs nothing", () => {
      const { enrollment, store, profiles, possibleCommits, request } = setup();

      enrollment.close();
      const again = createAgentEnrollment(
        { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
        request,
      );

      expect(again).not.toBe(enrollment);
    });
  });
});

const pastExpiry = (request: AgentLinkRequest) =>
  jest.spyOn(Date, "now").mockReturnValue(Date.parse(request.expiresAt) + 1);

describe("createAgentEnrollment around the device steps", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should refuse a delivery once the request expired, before the relay", async () => {
    const { enrollment, session, steps, channel, request } = setup();
    await enrollment.runDeviceSteps(session, steps);
    pastExpiry(request);

    await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentRequestExpiredError);
    expect(channel.deliver).not.toHaveBeenCalled();
  });

  it("should refuse to connect or reject once the request expired, before the relay", async () => {
    const { enrollment, channel, request } = setup();
    pastExpiry(request);

    await expect(enrollment.connect()).rejects.toBeInstanceOf(AgentRequestExpiredError);
    await expect(enrollment.reject({ app18: "missing", app16: "missing" })).rejects.toBeInstanceOf(
      AgentRequestExpiredError,
    );
    expect(channel.connect).not.toHaveBeenCalled();
    expect(channel.reject).not.toHaveBeenCalled();
  });

  it("should give a relay failure this package's error type, with its cause", async () => {
    const { enrollment, channel } = setup();
    const cause = new Error("socket closed");
    channel.connect.mockRejectedValueOnce(cause);

    const connecting = enrollment.connect();
    await expect(connecting).rejects.toBeInstanceOf(AgentRelayError);
    await expect(connecting).rejects.toMatchObject({ cause });
  });

  it.each([
    ["deliver", "deliver"],
    ["reject", "reject"],
  ] as const)(
    "should give a failure of the relay's %s this package's error type",
    async (_label, call) => {
      const { enrollment, session, steps, channel } = setup();
      channel[call].mockRejectedValueOnce(new Error("relay down"));
      if (call === "deliver") await enrollment.runDeviceSteps(session, steps);

      const sending =
        call === "deliver"
          ? enrollment.deliver()
          : enrollment.reject({ app18: "missing", app16: "missing" });
      await expect(sending).rejects.toBeInstanceOf(AgentRelayError);
    },
  );

  it("should pass this package's own errors from the relay through unchanged", async () => {
    const { enrollment, channel } = setup();
    const closed = new AgentEnrollmentClosedError();
    channel.connect.mockRejectedValueOnce(closed);

    await expect(enrollment.connect()).rejects.toBe(closed);
  });

  it("should refuse device steps on another environment than the link's", async () => {
    const { enrollment, session, steps, sdk } = setup();

    await expect(
      enrollment.runDeviceSteps(session, { ...steps, environment: "staging" }),
    ).rejects.toBeInstanceOf(AgentEnvironmentMismatchError);
    expect(sdk.createStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should save no profile before the device steps", async () => {
    const { enrollment, profiles } = setup();

    await expect(enrollment.saveProfile()).rejects.toBeInstanceOf(AgentDeviceStepsMissingError);
    expect(profiles.create).not.toHaveBeenCalled();
  });

  it("should save no profile when the Ledger Sync grant failed after the App-18 step", async () => {
    const { enrollment, session, steps, sdk, profiles } = setup();
    sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(new Error("timeout"));
    await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
      "timeout",
    );

    await expect(enrollment.saveProfile()).rejects.toBeInstanceOf(AgentDeviceStepsMissingError);
    expect(profiles.create).not.toHaveBeenCalled();
  });

  it("should save the profile once a retry without sharing succeeds", async () => {
    const { enrollment, session, steps, sdk, profiles } = setup();
    sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
    await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
      "failure",
    );

    await enrollment.runDeviceSteps(session, steps);
    await enrollment.saveProfile();

    expect(profiles.create).toHaveBeenCalledTimes(1);
  });

  it("should deliver nothing when the Ledger Sync step failed before its grant started", async () => {
    const { enrollment, session, steps, channel, possibleCommits } = setup();
    possibleCommits.mark.mockImplementation(async commit => {
      if (commit.accountAccess) throw new Error("store full");
    });
    await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
      "store full",
    );

    await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentDeviceStepsMissingError);
    expect(channel.deliver).not.toHaveBeenCalled();
  });

  it("should refuse to deliver without account access when a grant of the agent is recorded after the steps", async () => {
    const { enrollment, session, steps, channel, possibleCommits } = setup();
    await enrollment.runDeviceSteps(session, steps);
    possibleCommits.hasAccountAccessForAgent.mockResolvedValueOnce(true);

    await expect(enrollment.deliver()).rejects.toBeInstanceOf(AgentAccountAccessIncompleteError);
    expect(channel.deliver).not.toHaveBeenCalled();
  });

  it("should save no profile while the device steps run", async () => {
    const { enrollment, session, steps, createStream, profiles } = setup();
    const written = deferred<undefined>();
    createStream(async () => {
      await written.promise;
    });
    const running = enrollment.runDeviceSteps(session, steps);

    await expect(enrollment.saveProfile()).rejects.toBeInstanceOf(AgentDeviceStepsRunningError);
    written.resolve(undefined);
    await running.catch(() => undefined);
    expect(profiles.create).not.toHaveBeenCalled();
  });

  it("should save no profile once a rejection started", async () => {
    const { enrollment, profiles } = setup();
    await enrollment.reject({ app18: "missing", app16: "missing" });

    await expect(enrollment.saveProfile()).rejects.toBeInstanceOf(AgentEnrollmentRejectedError);
    expect(profiles.create).not.toHaveBeenCalled();
  });

  it("should release the agent when closing the relay throws", () => {
    const { enrollment, channel, store, profiles, possibleCommits, request } = setup();
    channel.close.mockImplementationOnce(() => {
      throw new Error("socket");
    });

    expect(() => enrollment.close()).toThrow(AgentRelayError);
    const again = createAgentEnrollment(
      { store, profiles, possibleCommits, relayBaseUrl: "https://relay" },
      request,
    );
    expect(again).not.toBe(enrollment);
  });

  describe("the App-18 access after the Ledger Sync step", () => {
    it("should fail, and run the App-18 step again on a retry, when the agent left its stream meanwhile", async () => {
      const { enrollment, session, steps, sdk, app16Streams } = setup();
      const listStreams = sdk.getStreams.getMockImplementation();
      sdk.addMemberToApplicationWithDevice.mockImplementationOnce(async () => {
        sdk.getStreams.mockImplementation(async (...[, , { pathPrefix }]) =>
          pathPrefix === "m/0'/16'/" ? app16Streams() : [],
        );
        return "m/0'/16'/1'";
      });

      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
      ).rejects.toBeInstanceOf(AgentApp18AccessLostError);
      if (listStreams) sdk.getStreams.mockImplementation(listStreams);
      const app18Reads = sdk.getApplicationStream.mock.calls.length;

      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
      ).resolves.toMatchObject({ accountAccess: { applicationPath: "m/0'/16'/1'" } });
      expect(sdk.getApplicationStream.mock.calls.length).toBeGreaterThan(app18Reads);
    });

    it("should ask no Ledger Sync approval on a retry for an agent that lost its App-18 stream", async () => {
      const { enrollment, session, steps, sdk, app16Streams } = setup();
      sdk.addMemberToApplicationWithDevice.mockRejectedValueOnce(namedError("UserRefusedOnDevice"));
      await expect(enrollment.runDeviceSteps(session, { ...steps, ledgerSync })).rejects.toThrow(
        "failure",
      );
      sdk.getStreams.mockImplementation(async (...[, , { pathPrefix }]) =>
        pathPrefix === "m/0'/16'/" ? app16Streams() : [],
      );

      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
      ).rejects.toBeInstanceOf(AgentApp18AccessLostError);
      expect(sdk.addMemberToApplicationWithDevice).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["closed", (stream: ReturnType<typeof agentStream>) => ({ ...stream, closed: true })],
      [
        "without the agent",
        (stream: ReturnType<typeof agentStream>) => ({ ...stream, members: [] }),
      ],
    ])(
      "should fail when the agent's App-18 stream is %s after the Ledger Sync step",
      async (_label, change) => {
        const { enrollment, session, steps, sdk, app16Streams } = setup();
        const listStreams = sdk.getStreams.getMockImplementation();
        sdk.addMemberToApplicationWithDevice.mockImplementationOnce(async () => {
          sdk.getStreams.mockImplementation(async (...args) => {
            const listed = (await listStreams?.(...args)) ?? [];
            return args[2].pathPrefix === "m/0'/16'/" ? app16Streams() : listed.map(change);
          });
          return "m/0'/16'/1'";
        });

        await expect(
          enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
        ).rejects.toBeInstanceOf(AgentApp18AccessLostError);
      },
    );

    it("should fail when another wallet rotated the App-18 stream meanwhile", async () => {
      const { enrollment, session, steps, sdk, identity } = setup();
      sdk.restoreTrustchain
        .mockResolvedValueOnce(identity.trustchain)
        .mockResolvedValueOnce(identity.trustchain)
        .mockResolvedValueOnce({ ...identity.trustchain, applicationPath: "m/0'/18'/1'" });

      await expect(
        enrollment.runDeviceSteps(session, { ...steps, ledgerSync }),
      ).rejects.toBeInstanceOf(App18StreamRotatedError);
    });
  });
});
