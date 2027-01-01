import {
  AGENT_OBJECT_PATH,
  AGENT_PUBKEY,
  agentMember,
  agentStream,
  createAgentSession,
  createPossibleCommitStore,
  deferred,
} from "../__tests__/agentTestKit";
import { buildMember } from "../__tests__/identityTestKit";
import {
  AgentAccessPendingError,
  AgentAccountAccessRemainsError,
  AgentApp16AccessError,
  AgentDeviceStepExpiredError,
  AgentEnrollmentInProgressError,
  AgentLegacyAccessError,
  AgentStreamStillOpenError,
} from "../errors";
import { agentOperation } from "../internals/agentOperations";
import { DEVICE_STEP_WINDOW_MS } from "../internals/deviceStepWindow";
import { POSSIBLE_COMMIT_RETENTION_MS } from "../ports/agents";
import { agentRestoreOffer, removeAgentAccess } from "./agentRemoval";

const STREAM_PATH = `${AGENT_OBJECT_PATH}/0'`;

function setup(hasMember: boolean | undefined) {
  const open = agentStream(STREAM_PATH);
  const harness = createAgentSession([[open], [{ ...open, closed: true }]]);
  const app16 = {
    hasMember: jest.fn<Promise<boolean | undefined>, [string]>().mockResolvedValue(hasMember),
    // As the wallet's Ledger Sync: the member is gone once removed.
    removeMember: jest.fn<Promise<void>, [string]>().mockImplementation(async () => {
      app16.hasMember.mockResolvedValue(false);
    }),
  };
  const { marks, possibleCommits } = createPossibleCommitStore();
  return {
    ...harness,
    app16,
    marks,
    possibleCommits,
    deps: { store: harness.store, session: harness.session, app16, possibleCommits },
  };
}

describe("removeAgentAccess", () => {
  it("should forget the agent's marks once its accesses are removed", async () => {
    const { deps, identity, possibleCommits } = setup(true);

    await removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY });

    expect(possibleCommits.forgetAgent).toHaveBeenCalledWith(
      AGENT_PUBKEY,
      identity.trustchain.rootId,
    );
  });

  it("should refuse, before any change, while a Ledger Sync grant may not be listed yet", async () => {
    const { deps, identity, app16, sdk, possibleCommits } = setup(false);
    possibleCommits.hasAccountAccessForAgent.mockResolvedValue(true);

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).rejects.toBeInstanceOf(AgentAccessPendingError);
    expect(sdk.closeStreamWithDevice).not.toHaveBeenCalled();
    expect(app16.removeMember).not.toHaveBeenCalled();
    expect(possibleCommits.forgetAgent).not.toHaveBeenCalled();
  });

  it("should refuse, before any change, while a stream of the agent may not be listed yet", async () => {
    const harness = createAgentSession([[]]);
    const { app16, possibleCommits } = setup(true);
    possibleCommits.hasUnlistedStreamForAgent.mockResolvedValue(true);

    await expect(
      removeAgentAccess(
        { store: harness.store, session: harness.session, app16, possibleCommits },
        { identity: harness.identity, agentPublicKey: AGENT_PUBKEY },
      ),
    ).rejects.toBeInstanceOf(AgentAccessPendingError);
    expect(app16.removeMember).not.toHaveBeenCalled();
    expect(possibleCommits.hasUnlistedStreamForAgent).toHaveBeenCalledWith(
      AGENT_PUBKEY,
      harness.identity.trustchain.rootId,
      [],
    );
  });

  it("should check the records against every listed stream, closed ones too", async () => {
    const open = agentStream(STREAM_PATH);
    const closedEarlier = { ...agentStream(`${AGENT_OBJECT_PATH}/1'`), closed: true };
    const harness = createAgentSession([
      [open, closedEarlier],
      [{ ...open, closed: true }, closedEarlier],
    ]);
    const { app16, possibleCommits } = setup(true);

    await removeAgentAccess(
      { store: harness.store, session: harness.session, app16, possibleCommits },
      { identity: harness.identity, agentPublicKey: AGENT_PUBKEY },
    );

    expect(possibleCommits.hasUnlistedStreamForAgent).toHaveBeenCalledWith(
      AGENT_PUBKEY,
      harness.identity.trustchain.rootId,
      [STREAM_PATH, `${AGENT_OBJECT_PATH}/1'`],
    );
  });

  it("should refuse, before any change, while another stream of the agent may not be listed yet", async () => {
    const { deps, identity, app16, sdk, possibleCommits } = setup(true);
    possibleCommits.hasUnlistedStreamForAgent.mockResolvedValue(true);

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).rejects.toBeInstanceOf(AgentAccessPendingError);
    expect(possibleCommits.hasUnlistedStreamForAgent).toHaveBeenCalledWith(
      AGENT_PUBKEY,
      identity.trustchain.rootId,
      [STREAM_PATH],
    );
    expect(app16.removeMember).not.toHaveBeenCalled();
    expect(sdk.closeStreamWithDevice).not.toHaveBeenCalled();
    expect(possibleCommits.forgetAgent).not.toHaveBeenCalled();
  });

  it("should refuse a second removal of the agent while the first runs", async () => {
    const { deps, identity, app16 } = setup(false);
    let answer: ((value: boolean | undefined) => void) | undefined;
    app16.hasMember.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          answer = resolve;
        }),
    );
    const first = removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY });

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).rejects.toBeInstanceOf(AgentEnrollmentInProgressError);
    answer?.(undefined);
    await expect(first).rejects.toBeInstanceOf(AgentApp16AccessError);
  });

  it("should query the agent's records under its lowercase key", async () => {
    const { deps, identity, possibleCommits } = setup(false);
    possibleCommits.hasAccountAccessForAgent.mockResolvedValue(true);
    const agentKey = `02${"ab".repeat(32)}`;

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: agentKey.toUpperCase() }),
    ).rejects.toBeInstanceOf(AgentAccessPendingError);
    expect(possibleCommits.hasAccountAccessForAgent).toHaveBeenCalledWith(
      agentKey,
      identity.trustchain.rootId,
    );
  });

  it("should remove the agent's Ledger Sync access although a grant mark remains", async () => {
    const { deps, identity, app16, possibleCommits } = setup(true);
    possibleCommits.hasAccountAccessForAgent.mockResolvedValue(true);

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).resolves.toEqual({ accountAccessRemoved: true, closedPaths: [STREAM_PATH] });
    expect(app16.removeMember).toHaveBeenCalledWith(AGENT_PUBKEY);
  });

  it("should remove account access before closing the agent's streams", async () => {
    const { deps, identity, app16, sdk } = setup(true);
    const order: string[] = [];
    app16.removeMember.mockImplementation(async () => {
      order.push("app16");
      app16.hasMember.mockResolvedValue(false);
    });
    sdk.closeStreamWithDevice.mockImplementation(async () => {
      order.push("app18");
      return true;
    });

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).resolves.toEqual({ accountAccessRemoved: true, closedPaths: [STREAM_PATH] });
    expect(order).toEqual(["app16", "app18"]);
    expect(agentOperation(deps.possibleCommits, AGENT_PUBKEY)).toBeUndefined();
  });

  it("should refuse to report the removal done when another wallet granted account access again meanwhile", async () => {
    const { deps, identity, app16, sdk, possibleCommits } = setup(true);
    sdk.closeStreamWithDevice.mockImplementationOnce(async () => {
      app16.hasMember.mockResolvedValue(true);
      return true;
    });

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).rejects.toBeInstanceOf(AgentAccountAccessRemainsError);
    expect(possibleCommits.forgetAgent).not.toHaveBeenCalled();
  });

  it("should not report the removal done when Ledger Sync cannot be read at its end", async () => {
    const { deps, identity, app16, sdk } = setup(true);
    sdk.closeStreamWithDevice.mockImplementationOnce(async () => {
      app16.hasMember.mockResolvedValue(undefined);
      return true;
    });

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).rejects.toBeInstanceOf(AgentApp16AccessError);
  });

  it("should read Ledger Sync again at its end when the user confirmed removal without it", async () => {
    const { deps, identity, app16 } = setup(undefined);

    await expect(
      removeAgentAccess(deps, {
        identity,
        agentPublicKey: AGENT_PUBKEY,
        withoutAccountAccess: true,
      }),
    ).resolves.toMatchObject({ accountAccessRemoved: false });
    expect(app16.hasMember).toHaveBeenCalledTimes(2);
  });

  it("should refuse to report the removal done when Ledger Sync, unreadable at first, lists the agent at its end", async () => {
    const { deps, identity, app16, sdk, possibleCommits } = setup(undefined);
    sdk.closeStreamWithDevice.mockImplementationOnce(async () => {
      app16.hasMember.mockResolvedValue(true);
      return true;
    });

    await expect(
      removeAgentAccess(deps, {
        identity,
        agentPublicKey: AGENT_PUBKEY,
        withoutAccountAccess: true,
      }),
    ).rejects.toBeInstanceOf(AgentAccountAccessRemainsError);
    expect(possibleCommits.forgetAgent).not.toHaveBeenCalled();
  });

  it.each([
    [true, 1],
    [false, 0],
  ])(
    "should not report the removal done when Ledger Sync answered %s at first and cannot be read at its end, although the user confirmed removal without it",
    async (listedAtFirst, removals) => {
      const { deps, identity, app16, sdk, marks, possibleCommits } = setup(listedAtFirst);
      sdk.closeStreamWithDevice.mockImplementationOnce(async () => {
        app16.hasMember.mockResolvedValue(undefined);
        return true;
      });

      await expect(
        removeAgentAccess(deps, {
          identity,
          agentPublicKey: AGENT_PUBKEY,
          withoutAccountAccess: true,
        }),
      ).rejects.toBeInstanceOf(AgentApp16AccessError);
      expect(app16.removeMember).toHaveBeenCalledTimes(removals);
      expect(possibleCommits.forgetAgent).not.toHaveBeenCalled();
      expect([...marks.values()].map(mark => mark.streamPath)).toContain(STREAM_PATH);
    },
  );

  it("should keep account access when the App-18 side refuses the removal", async () => {
    const { deps, identity, app16, sdk } = setup(true);
    sdk.getApplicationStream.mockResolvedValue(
      agentStream("m/0'/18'/0'", [buildMember(), agentMember()]),
    );

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).rejects.toBeInstanceOf(AgentLegacyAccessError);
    expect(app16.removeMember).not.toHaveBeenCalled();
  });

  it("should keep the marks when the listing no longer shows a stream it closed", async () => {
    const { deps, identity, sdk, possibleCommits } = setup(false);
    sdk.getStreams.mockResolvedValueOnce([agentStream(STREAM_PATH)]).mockResolvedValueOnce([]);
    sdk.closeStreamWithDevice.mockResolvedValue(false);

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).rejects.toBeInstanceOf(AgentStreamStillOpenError);
    expect(possibleCommits.forgetAgent).not.toHaveBeenCalled();
  });

  it("should refuse a retry while the listing lacks a stream an earlier removal closed", async () => {
    const { deps, identity, sdk, marks } = setup(false);
    const open = agentStream(STREAM_PATH);
    const closed = { ...open, closed: true };
    sdk.getStreams
      .mockResolvedValueOnce([open])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([closed])
      .mockResolvedValueOnce([closed]);
    sdk.closeStreamWithDevice.mockResolvedValue(false);
    const remove = () => removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY });

    await expect(remove()).rejects.toBeInstanceOf(AgentStreamStillOpenError);
    const failedAt = Date.now();
    const [record] = [...marks.values()];
    expect(record).toMatchObject({
      attempt: `removal/root-1/${STREAM_PATH}`,
      agentKey: AGENT_PUBKEY,
      trustchainId: "root-1",
      streamPath: STREAM_PATH,
    });
    expect(Date.parse(record?.keepUntil ?? "")).toBeGreaterThanOrEqual(
      failedAt - 1000 + POSSIBLE_COMMIT_RETENTION_MS,
    );
    await expect(remove()).rejects.toBeInstanceOf(AgentAccessPendingError);
    await expect(remove()).resolves.toEqual({ accountAccessRemoved: false, closedPaths: [] });
    expect(sdk.closeStreamWithDevice).toHaveBeenCalledTimes(1);
    expect(marks.size).toBe(0);
  });

  it("should keep the record of a failed close from the failure, not from before the device prompt", async () => {
    const { deps, identity, sdk, marks } = setup(false);
    const start = Date.now();
    const now = jest.spyOn(Date, "now").mockReturnValue(start);
    try {
      sdk.closeStreamWithDevice.mockImplementationOnce(async () => {
        now.mockReturnValue(start + 12 * 60 * 1000);
        throw new Error("disconnected");
      });

      await expect(
        removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
      ).rejects.toThrow("disconnected");

      expect([...marks.values()].map(mark => mark.keepUntil)).toEqual([
        new Date(start + 12 * 60 * 1000 + POSSIBLE_COMMIT_RETENTION_MS).toISOString(),
      ]);
    } finally {
      now.mockRestore();
    }
  });

  it("should hold the agent until every record rewrite after a failed close settled", async () => {
    const { deps, identity, sdk, possibleCommits } = setup(false);
    const otherPath = `${AGENT_OBJECT_PATH}/1'`;
    sdk.getStreams.mockResolvedValueOnce([agentStream(STREAM_PATH), agentStream(otherPath)]);
    const rewrite = deferred<undefined>();
    const rewriteStarted = deferred<undefined>();
    sdk.closeStreamWithDevice.mockImplementationOnce(async () => {
      possibleCommits.mark.mockRejectedValueOnce(new Error("store")).mockImplementationOnce(() => {
        rewriteStarted.resolve(undefined);
        return rewrite.promise;
      });
      throw new Error("disconnected");
    });

    const removal = removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY });
    const settled = jest.fn();
    void removal.catch(() => undefined).then(settled);
    await rewriteStarted.promise;
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(settled).not.toHaveBeenCalled();
    expect(agentOperation(possibleCommits, AGENT_PUBKEY)).toBeDefined();
    rewrite.resolve(undefined);
    await expect(removal).rejects.toThrow("disconnected");
    expect(agentOperation(possibleCommits, AGENT_PUBKEY)).toBeUndefined();
  });

  it("should keep the records of every stream from the failure when a later close fails", async () => {
    const { deps, identity, sdk, marks } = setup(false);
    const otherPath = `${AGENT_OBJECT_PATH}/1'`;
    sdk.getStreams.mockResolvedValueOnce([agentStream(STREAM_PATH), agentStream(otherPath)]);
    const start = Date.now();
    const now = jest.spyOn(Date, "now").mockReturnValue(start);
    try {
      sdk.closeStreamWithDevice.mockResolvedValueOnce(true).mockImplementationOnce(async () => {
        now.mockReturnValue(start + 12 * 60 * 1000);
        throw new Error("disconnected");
      });

      await expect(
        removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
      ).rejects.toThrow("disconnected");

      const keepUntil = new Date(start + 12 * 60 * 1000 + POSSIBLE_COMMIT_RETENTION_MS);
      expect(new Map([...marks.values()].map(mark => [mark.streamPath, mark.keepUntil]))).toEqual(
        new Map([
          [STREAM_PATH, keepUntil.toISOString()],
          [otherPath, keepUntil.toISOString()],
        ]),
      );
    } finally {
      now.mockRestore();
    }
  });

  it("should keep the record past the closes' last allowed write when a close fails at once", async () => {
    const { deps, identity, sdk, marks } = setup(false);
    const start = Date.now();
    const now = jest.spyOn(Date, "now").mockReturnValue(start);
    try {
      sdk.closeStreamWithDevice.mockRejectedValueOnce(new Error("disconnected"));

      await expect(
        removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
      ).rejects.toThrow("disconnected");

      expect([...marks.values()].map(mark => mark.keepUntil)).toEqual([
        new Date(start + DEVICE_STEP_WINDOW_MS + POSSIBLE_COMMIT_RETENTION_MS).toISOString(),
      ]);
    } finally {
      now.mockRestore();
    }
  });

  it.each([
    ["forgetting the grant records", "forgetAccountAccessForAgent"],
    ["forgetting the records", "forgetAgent"],
  ] as const)(
    "should complete the removal when %s throws before returning a promise",
    async (_label, method) => {
      const { deps, identity, sdk, possibleCommits } = setup(true);
      possibleCommits[method].mockImplementationOnce(() => {
        throw new Error("store");
      });

      await expect(
        removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
      ).resolves.toEqual({ accountAccessRemoved: true, closedPaths: [STREAM_PATH] });
      expect(sdk.closeStreamWithDevice).toHaveBeenCalledTimes(1);
    },
  );

  it("should send no close once the closes' window ended", async () => {
    const { deps, identity, sdk, marks } = setup(false);
    const otherPath = `${AGENT_OBJECT_PATH}/1'`;
    sdk.getStreams.mockResolvedValueOnce([agentStream(STREAM_PATH), agentStream(otherPath)]);
    const start = Date.now();
    const now = jest.spyOn(Date, "now").mockReturnValue(start);
    try {
      sdk.closeStreamWithDevice.mockImplementationOnce(async () => {
        now.mockReturnValue(start + DEVICE_STEP_WINDOW_MS);
        return true;
      });

      const removal = removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY });
      await expect(removal).rejects.toBeInstanceOf(AgentDeviceStepExpiredError);
      await expect(removal).rejects.toThrow("the streams it had not closed yet stay open");
      expect(sdk.closeStreamWithDevice).toHaveBeenCalledTimes(1);
      expect(marks.size).toBe(2);
    } finally {
      now.mockRestore();
    }
  });

  it("should stop a close the user approved after the closes' window ended", async () => {
    const { deps, identity, sdk, marks } = setup(false);
    const start = Date.now();
    const now = jest.spyOn(Date, "now").mockReturnValue(start);
    try {
      sdk.closeStreamWithDevice.mockImplementationOnce(async (...[, , , callbacks]) => {
        callbacks?.onStartRequestUserInteraction?.();
        now.mockReturnValue(start + DEVICE_STEP_WINDOW_MS);
        callbacks?.onEndRequestUserInteraction?.();
        return true;
      });

      await expect(
        removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
      ).rejects.toBeInstanceOf(AgentDeviceStepExpiredError);
      expect(marks.size).toBe(1);
    } finally {
      now.mockRestore();
    }
  });

  it("should start no close prompt once the window ended during the SDK's own reads", async () => {
    const { deps, identity, sdk, callbacks: appCallbacks } = setup(false);
    const appPromptStarted = jest.fn();
    appCallbacks.onStartRequestUserInteraction = appPromptStarted;
    const start = Date.now();
    const now = jest.spyOn(Date, "now").mockReturnValue(start);
    try {
      sdk.closeStreamWithDevice.mockImplementationOnce(async (...[, , , callbacks]) => {
        now.mockReturnValue(start + DEVICE_STEP_WINDOW_MS);
        callbacks?.onStartRequestUserInteraction?.();
        return true;
      });

      await expect(
        removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
      ).rejects.toBeInstanceOf(AgentDeviceStepExpiredError);
      expect(appPromptStarted).not.toHaveBeenCalled();
    } finally {
      now.mockRestore();
    }
  });

  it("should give the closes their window after the Ledger Sync access removal's own prompts", async () => {
    const { deps, identity, sdk, app16, marks } = setup(true);
    const start = Date.now();
    const removedAt = start + 12 * 60 * 1000;
    const now = jest.spyOn(Date, "now").mockReturnValue(start);
    try {
      app16.removeMember.mockImplementationOnce(async () => {
        now.mockReturnValue(removedAt);
      });
      sdk.closeStreamWithDevice.mockRejectedValueOnce(new Error("disconnected"));

      await expect(
        removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
      ).rejects.toThrow("disconnected");

      expect(sdk.closeStreamWithDevice).toHaveBeenCalledTimes(1);
      expect([...marks.values()].map(mark => mark.keepUntil)).toEqual([
        new Date(removedAt + DEVICE_STEP_WINDOW_MS + POSSIBLE_COMMIT_RETENTION_MS).toISOString(),
      ]);
    } finally {
      now.mockRestore();
    }
  });

  it("should let a retry through once the record of a stream the listing lacks expired", async () => {
    const { deps, identity, sdk, marks } = setup(false);
    sdk.getStreams.mockResolvedValueOnce([agentStream(STREAM_PATH)]).mockResolvedValue([]);
    sdk.closeStreamWithDevice.mockResolvedValue(false);
    const remove = () => removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY });
    await expect(remove()).rejects.toBeInstanceOf(AgentStreamStillOpenError);

    for (const [attempt, mark] of marks) {
      marks.set(attempt, { ...mark, keepUntil: new Date(Date.now() - 1).toISOString() });
    }

    await expect(remove()).resolves.toEqual({ accountAccessRemoved: false, closedPaths: [] });
  });

  it("should change nothing when the record of a stream it closes cannot be written", async () => {
    const { deps, identity, sdk, app16, possibleCommits } = setup(true);
    possibleCommits.mark.mockRejectedValueOnce(new Error("store unavailable"));

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).rejects.toThrow("store unavailable");
    expect(app16.removeMember).not.toHaveBeenCalled();
    expect(sdk.closeStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should refuse a retry while the grant records it could not forget remain", async () => {
    const { deps, identity, sdk, app16, possibleCommits } = setup(true);
    await possibleCommits.mark({
      attempt: "grant",
      agentKey: AGENT_PUBKEY,
      trustchainId: identity.trustchain.rootId,
      accountAccess: true,
      keepUntil: "2099-01-01T00:00:00.000Z",
    });
    possibleCommits.forgetAccountAccessForAgent.mockRejectedValueOnce(new Error("store"));
    sdk.closeStreamWithDevice.mockRejectedValueOnce(new Error("disconnected"));
    const remove = () => removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY });

    await expect(remove()).rejects.toThrow("disconnected");
    app16.hasMember.mockResolvedValue(false);

    await expect(remove()).rejects.toBeInstanceOf(AgentAccessPendingError);
  });

  it("should let a retry through after the Ledger Sync access was removed and the close failed", async () => {
    const { deps, identity, sdk, app16, marks, possibleCommits } = setup(true);
    const record = {
      agentKey: AGENT_PUBKEY,
      trustchainId: identity.trustchain.rootId,
      keepUntil: "2099-01-01T00:00:00.000Z",
    };
    await possibleCommits.mark({ ...record, attempt: "grant", accountAccess: true });
    await possibleCommits.mark({ ...record, attempt: "stream", streamPath: STREAM_PATH });
    const open = agentStream(STREAM_PATH);
    sdk.getStreams
      .mockResolvedValueOnce([open])
      .mockResolvedValueOnce([open])
      .mockResolvedValueOnce([{ ...open, closed: true }]);
    sdk.closeStreamWithDevice.mockRejectedValueOnce(new Error("disconnected"));
    const remove = () => removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY });

    await expect(remove()).rejects.toThrow("disconnected");
    expect(app16.removeMember).toHaveBeenCalledTimes(1);
    expect([...marks.keys()].sort()).toEqual([`removal/root-1/${STREAM_PATH}`, "stream"]);
    app16.hasMember.mockResolvedValue(false);

    await expect(remove()).resolves.toEqual({
      accountAccessRemoved: false,
      closedPaths: [STREAM_PATH],
    });
    expect(marks.size).toBe(0);
  });

  it("should only close the streams of an agent without account access", async () => {
    const { deps, identity, app16 } = setup(false);

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).resolves.toEqual({ accountAccessRemoved: false, closedPaths: [STREAM_PATH] });
    expect(app16.removeMember).not.toHaveBeenCalled();
  });

  it("should stop when Ledger Sync cannot tell whether the agent has account access", async () => {
    const { deps, identity, sdk } = setup(undefined);

    await expect(
      removeAgentAccess(deps, { identity, agentPublicKey: AGENT_PUBKEY }),
    ).rejects.toBeInstanceOf(AgentApp16AccessError);
    expect(sdk.closeStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should go on when the user confirmed the agent never had account access", async () => {
    const { deps, identity } = setup(undefined);

    await expect(
      removeAgentAccess(deps, {
        identity,
        agentPublicKey: AGENT_PUBKEY,
        withoutAccountAccess: true,
      }),
    ).resolves.toEqual({ accountAccessRemoved: false, closedPaths: [STREAM_PATH] });
  });
});

describe("agentRestoreOffer", () => {
  it.each([
    [{ hasProfile: true, app18: "missing", app16: "present" }, "agent-access"],
    [{ hasProfile: true, app18: "present", app16: "missing" }, "account-access"],
    [{ hasProfile: true, app18: "present", app16: "present" }, undefined],
    [{ hasProfile: true, app18: "missing", app16: "missing" }, undefined],
    [{ hasProfile: false, app18: "missing", app16: "present" }, undefined],
    [{ hasProfile: true, app18: "present", app16: "unknown" }, undefined],
    [{ hasProfile: true, app18: "unknown", app16: "present" }, undefined],
  ] as const)("should offer %p as %p", (status, offer) => {
    expect(agentRestoreOffer(status)).toBe(offer);
  });
});
