import {
  AGENT_OBJECT_PATH,
  AGENT_PUBKEY,
  DEVICE_ID,
  agentKey,
  agentMember,
  agentStream,
  createAgentSession,
} from "../__tests__/agentTestKit";
import { OTHER_PUBKEY, buildMember, buildStream } from "../__tests__/identityTestKit";
import {
  AgentLegacyAccessError,
  AgentNameTooLongError,
  AgentStreamMismatchError,
  AgentStreamNotListedError,
  AgentStreamStillOpenError,
  App18IdentityStaleError,
  App18StreamRotatedError,
  App18StreamClosedError,
} from "../errors";
import { addAgentToApp18, removeAgentFromApp18 } from "./app18AgentAccess";

const STREAM_PATH = `${AGENT_OBJECT_PATH}/0'`;

describe("addAgentToApp18", () => {
  it("should create the agent's stream on the device with identify-only permissions", async () => {
    const harness = createAgentSession([[], [agentStream(STREAM_PATH)]]);

    const access = await addAgentToApp18(harness.dependencies, {
      identity: harness.identity,
      agent: agentKey,
    });

    expect(access).toEqual({ trustchainId: "root-1", streamPath: STREAM_PATH });
    expect(harness.sdk.createStreamWithDevice).toHaveBeenCalledTimes(1);
    expect(harness.sdk.createStreamWithDevice).toHaveBeenCalledWith(
      DEVICE_ID,
      harness.identity.trustchain,
      STREAM_PATH,
      { id: AGENT_PUBKEY, name: "Portfolio Bot", permissions: 0x00 },
      harness.callbacks,
    );
  });

  it("should sign nothing when the agent already holds its open stream", async () => {
    const harness = createAgentSession([[agentStream(STREAM_PATH)]]);

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).resolves.toEqual({ trustchainId: "root-1", streamPath: STREAM_PATH });
    expect(harness.sdk.createStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should refuse a name too long for the device before any device step", async () => {
    const harness = createAgentSession([[]]);

    await expect(
      addAgentToApp18(harness.dependencies, {
        identity: harness.identity,
        agent: { ...agentKey, name: `${"\u20AC".repeat(70)}a` },
      }),
    ).rejects.toBeInstanceOf(AgentNameTooLongError);
    expect(harness.sdk.createStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should refuse a closed App-18 stream before any device step", async () => {
    const harness = createAgentSession([[]]);
    harness.sdk.getApplicationStream.mockResolvedValue({ ...buildStream(), closed: true });

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(App18StreamClosedError);
    expect(harness.sdk.createStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should refuse a new stream for an agent the web app left in the shared App-18 stream", async () => {
    const harness = createAgentSession([[]]);
    harness.sdk.getApplicationStream.mockResolvedValue(buildStream([buildMember(), agentMember()]));

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(AgentLegacyAccessError);
    expect(harness.sdk.createStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should refuse to reuse the stream of an agent also left in the shared App-18 stream", async () => {
    const harness = createAgentSession([[agentStream(STREAM_PATH)]]);
    harness.sdk.getApplicationStream.mockResolvedValue(buildStream([buildMember(), agentMember()]));

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(AgentLegacyAccessError);
    expect(harness.sdk.createStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should accept a stream the web app created with the wallet member in it", async () => {
    const harness = createAgentSession([
      [agentStream(STREAM_PATH, [agentMember(), buildMember()])],
    ]);

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).resolves.toMatchObject({ streamPath: STREAM_PATH });
  });

  it.each([
    ["another member", [agentMember(), buildMember({ id: OTHER_PUBKEY })]],
    ["the agent with other permissions", [agentMember({ permissions: 0x03 })]],
    ["the wallet member with other permissions", [agentMember(), buildMember({ permissions: 0 })]],
  ])("should refuse an agent stream holding %s", async (_label, members) => {
    const harness = createAgentSession([[agentStream(STREAM_PATH, members)]]);

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(AgentStreamMismatchError);
    expect(harness.sdk.createStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should refuse when the store no longer holds this identity", async () => {
    const harness = createAgentSession();
    harness.store.load.mockResolvedValue(undefined);

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(App18IdentityStaleError);
    expect(harness.sdk.restoreTrustchain).not.toHaveBeenCalled();
  });

  it("should refuse when the created stream is not listed afterwards", async () => {
    const harness = createAgentSession([[], []]);

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(AgentStreamNotListedError);
  });

  it("should refuse another open stream of the agent listed instead of the created one", async () => {
    const harness = createAgentSession([[], [agentStream(`${AGENT_OBJECT_PATH}/1'`)]]);

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(AgentStreamNotListedError);
    expect(harness.sdk.createStreamWithDevice).toHaveBeenCalledWith(
      DEVICE_ID,
      harness.identity.trustchain,
      STREAM_PATH,
      expect.anything(),
      harness.callbacks,
    );
  });

  it("should take the created stream when another open stream of the agent is listed too", async () => {
    const harness = createAgentSession([
      [],
      [agentStream(STREAM_PATH), agentStream(`${AGENT_OBJECT_PATH}/1'`)],
    ]);

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).resolves.toMatchObject({ streamPath: STREAM_PATH });
  });

  it("should refuse the created stream when it is listed closed", async () => {
    const harness = createAgentSession([[], [agentStream(STREAM_PATH, undefined, true)]]);

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(AgentStreamNotListedError);
  });

  it("should fail when another wallet rotated the App-18 stream during the device prompt", async () => {
    const harness = createAgentSession([[], [agentStream(STREAM_PATH)]]);
    const { trustchain } = harness.identity;
    harness.sdk.restoreTrustchain
      .mockResolvedValueOnce(trustchain)
      .mockResolvedValueOnce({ ...trustchain, applicationPath: "m/0'/18'/1'" });

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(App18StreamRotatedError);
    expect(harness.sdk.createStreamWithDevice).toHaveBeenCalledTimes(1);
  });

  it("should read the App-18 application stream once before the device write, and again after it", async () => {
    const harness = createAgentSession([[], [agentStream(STREAM_PATH)]]);
    harness.sdk.createStreamWithDevice.mockImplementationOnce(async () => {
      expect(harness.sdk.getApplicationStream).toHaveBeenCalledTimes(1);
    });

    await addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey });

    expect(harness.sdk.getApplicationStream).toHaveBeenCalledTimes(2);
  });

  it("should read the App-18 application stream once when the agent already holds its stream", async () => {
    const harness = createAgentSession([[agentStream(STREAM_PATH)]]);

    await addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey });

    expect(harness.sdk.getApplicationStream).toHaveBeenCalledTimes(1);
  });

  it("should fail when another wallet put the agent in the shared App-18 stream during the device prompt", async () => {
    const harness = createAgentSession([[], [agentStream(STREAM_PATH)]]);
    harness.sdk.getApplicationStream
      .mockResolvedValueOnce(buildStream([buildMember()]))
      .mockResolvedValueOnce(buildStream([buildMember(), agentMember()]));

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(AgentLegacyAccessError);
    expect(harness.sdk.createStreamWithDevice).toHaveBeenCalledTimes(1);
  });

  it("should fail when another wallet rotated the App-18 stream while an existing stream was read", async () => {
    const harness = createAgentSession([[agentStream(STREAM_PATH)]]);
    const { trustchain } = harness.identity;
    harness.sdk.restoreTrustchain
      .mockResolvedValueOnce(trustchain)
      .mockResolvedValueOnce({ ...trustchain, applicationPath: "m/0'/18'/1'" });

    await expect(
      addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey }),
    ).rejects.toBeInstanceOf(App18StreamRotatedError);
    expect(harness.sdk.createStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should not save the identity when the restored trustchain is unchanged", async () => {
    const harness = createAgentSession([[agentStream(STREAM_PATH)]]);

    await addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey });

    expect(harness.store.saveComplete).not.toHaveBeenCalled();
  });

  it("should save the trustchain the SDK restored after a rotation", async () => {
    const harness = createAgentSession([[agentStream(`m/0'/18'/1'/1'/0'`)]]);
    const rotated = { ...harness.identity.trustchain, applicationPath: "m/0'/18'/1'" };
    harness.sdk.restoreTrustchain.mockResolvedValue(rotated);

    await addAgentToApp18(harness.dependencies, { identity: harness.identity, agent: agentKey });

    expect(harness.store.saveComplete).toHaveBeenCalledTimes(1);
    expect(harness.store.saveComplete).toHaveBeenCalledWith({
      memberCredentials: harness.identity.memberCredentials,
      trustchain: rotated,
    });
  });

  it("should keep the stored trustchain's other fields after a rotation", async () => {
    const harness = createAgentSession([[agentStream(`m/0'/18'/1'/1'/0'`)]]);
    const identity = {
      ...harness.identity,
      trustchain: { ...harness.identity.trustchain, futureField: "kept" },
    };
    const rotated = { ...harness.identity.trustchain, applicationPath: "m/0'/18'/1'" };
    harness.sdk.restoreTrustchain.mockResolvedValue(rotated);

    await addAgentToApp18(harness.dependencies, { identity, agent: agentKey });

    expect(harness.store.saveComplete).toHaveBeenCalledWith({
      memberCredentials: identity.memberCredentials,
      trustchain: { ...rotated, futureField: "kept" },
    });
  });
});

describe("removeAgentFromApp18", () => {
  it("should close every open stream holding the agent", async () => {
    const open = agentStream(STREAM_PATH);
    const harness = createAgentSession([[open], [{ ...open, closed: true }]]);

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).resolves.toEqual({ closedPaths: [STREAM_PATH] });
    expect(harness.sdk.closeStreamWithDevice).toHaveBeenCalledTimes(1);
    expect(harness.sdk.closeStreamWithDevice).toHaveBeenCalledWith(
      DEVICE_ID,
      harness.identity.trustchain,
      STREAM_PATH,
      harness.callbacks,
    );
  });

  it("should close the streams one device prompt at a time", async () => {
    const otherPath = `${AGENT_OBJECT_PATH}/1'`;
    const harness = createAgentSession([
      [agentStream(STREAM_PATH), agentStream(otherPath)],
      [
        agentStream(STREAM_PATH, [agentMember()], true),
        agentStream(otherPath, [agentMember()], true),
      ],
    ]);
    let finishFirst: ((closed: boolean) => void) | undefined;
    harness.sdk.closeStreamWithDevice.mockImplementationOnce(
      () =>
        new Promise<boolean>(resolve => {
          finishFirst = resolve;
        }),
    );

    const removal = removeAgentFromApp18(harness.dependencies, {
      identity: harness.identity,
      agentPublicKey: AGENT_PUBKEY,
    });
    await new Promise(resolve => setImmediate(resolve));
    expect(harness.sdk.closeStreamWithDevice).toHaveBeenCalledTimes(1);
    finishFirst?.(true);

    await expect(removal).resolves.toEqual({ closedPaths: [STREAM_PATH, otherPath] });
    expect(harness.sdk.closeStreamWithDevice).toHaveBeenCalledTimes(2);
  });

  it("should sign nothing when no open stream holds the agent", async () => {
    const harness = createAgentSession([[agentStream(STREAM_PATH, [agentMember()], true)]]);

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).resolves.toEqual({ closedPaths: [] });
    expect(harness.sdk.closeStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should fail when another wallet put the agent in the shared App-18 stream during the closes", async () => {
    const open = agentStream(STREAM_PATH);
    const harness = createAgentSession([[open], [{ ...open, closed: true }]]);
    harness.sdk.getApplicationStream
      .mockResolvedValueOnce(buildStream([buildMember()]))
      .mockResolvedValueOnce(buildStream([buildMember(), agentMember()]));

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).rejects.toBeInstanceOf(AgentLegacyAccessError);
    expect(harness.sdk.closeStreamWithDevice).toHaveBeenCalledTimes(1);
  });

  it("should fail when another wallet rotated the App-18 stream during the closes", async () => {
    const open = agentStream(STREAM_PATH);
    const harness = createAgentSession([[open], [{ ...open, closed: true }]]);
    const { trustchain } = harness.identity;
    harness.sdk.restoreTrustchain
      .mockResolvedValueOnce(trustchain)
      .mockResolvedValueOnce({ ...trustchain, applicationPath: "m/0'/18'/1'" });

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).rejects.toBeInstanceOf(App18StreamRotatedError);
    expect(harness.sdk.closeStreamWithDevice).toHaveBeenCalledTimes(1);
    // After the final reads: a rotation only raises the generation, so they were current.
    const lastRestore = Math.max(...harness.sdk.restoreTrustchain.mock.invocationCallOrder);
    expect(lastRestore).toBeGreaterThan(
      Math.max(...harness.sdk.getStreams.mock.invocationCallOrder),
    );
    expect(lastRestore).toBeGreaterThan(
      Math.max(...harness.sdk.getApplicationStream.mock.invocationCallOrder),
    );
  });

  it("should fail when another wallet put the agent in the shared App-18 stream while nothing was to close", async () => {
    const harness = createAgentSession([[]]);
    harness.sdk.getApplicationStream
      .mockResolvedValueOnce(buildStream([buildMember()]))
      .mockResolvedValueOnce(buildStream([buildMember(), agentMember()]));

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).rejects.toBeInstanceOf(AgentLegacyAccessError);
  });

  it("should fail when another wallet gave the agent a stream while nothing was to close", async () => {
    const harness = createAgentSession([[], [agentStream(STREAM_PATH)]]);

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).rejects.toMatchObject({ name: "AgentStreamStillOpenError", path: STREAM_PATH });
    expect(harness.sdk.closeStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should fail when a stream is still open after closing it", async () => {
    const harness = createAgentSession([[agentStream(STREAM_PATH)]]);

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).rejects.toBeInstanceOf(AgentStreamStillOpenError);
  });

  it("should fail when the listing no longer shows a stream it closed", async () => {
    const harness = createAgentSession([[agentStream(STREAM_PATH)], []]);
    harness.sdk.closeStreamWithDevice.mockResolvedValue(false);

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).rejects.toMatchObject({ name: "AgentStreamStillOpenError", path: STREAM_PATH });
  });

  it("should fail when another open stream of the agent is listed after the close", async () => {
    const otherPath = `${AGENT_OBJECT_PATH}/1'`;
    const harness = createAgentSession([
      [agentStream(STREAM_PATH)],
      [agentStream(STREAM_PATH, [agentMember()], true), agentStream(otherPath)],
    ]);

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).rejects.toMatchObject({ name: "AgentStreamStillOpenError", path: otherPath });
  });

  it("should accept a stream listed closed although the SDK sent no close", async () => {
    const harness = createAgentSession([
      [agentStream(STREAM_PATH)],
      [agentStream(STREAM_PATH, [agentMember()], true)],
    ]);
    harness.sdk.closeStreamWithDevice.mockResolvedValue(false);

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).resolves.toEqual({ closedPaths: [STREAM_PATH] });
  });

  it.each([
    ["another agent", [agentMember(), agentMember({ id: `02${"00000003"}${"0".repeat(56)}` })]],
    ["another member", [agentMember(), buildMember({ id: OTHER_PUBKEY })]],
  ])(
    "should refuse to close a stream that also holds %s, before the hook",
    async (_label, members) => {
      const harness = createAgentSession([[agentStream(STREAM_PATH, members)]]);
      const beforeClosing = jest.fn(async () => undefined);

      await expect(
        removeAgentFromApp18(harness.dependencies, {
          identity: harness.identity,
          agentPublicKey: AGENT_PUBKEY,
          beforeClosing,
        }),
      ).rejects.toBeInstanceOf(AgentStreamMismatchError);
      expect(beforeClosing).not.toHaveBeenCalled();
      expect(harness.sdk.closeStreamWithDevice).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["the wallet member, as the web app created it", [agentMember(), buildMember()]],
    ["the agent with other permissions", [agentMember({ permissions: 0x03 })]],
    ["the wallet member with other permissions", [agentMember(), buildMember({ permissions: 0 })]],
  ])("should close a stream that holds only the agent and %s", async (_label, members) => {
    const open = agentStream(STREAM_PATH, members);
    const harness = createAgentSession([[open], [{ ...open, closed: true }]]);

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).resolves.toEqual({ closedPaths: [STREAM_PATH] });
  });

  it("should run the hook after its checks and before closing a stream", async () => {
    const open = agentStream(STREAM_PATH);
    const harness = createAgentSession([[open], [{ ...open, closed: true }]]);
    const order: string[] = [];
    harness.sdk.closeStreamWithDevice.mockImplementation(async () => {
      order.push("close");
      return true;
    });

    await removeAgentFromApp18(harness.dependencies, {
      identity: harness.identity,
      agentPublicKey: AGENT_PUBKEY,
      beforeClosing: async () => void order.push("hook"),
    });

    expect(order).toEqual(["hook", "close"]);
  });

  it("should refuse an agent the web app left in the shared App-18 stream", async () => {
    const harness = createAgentSession();
    harness.sdk.getApplicationStream.mockResolvedValue(buildStream([buildMember(), agentMember()]));

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
      }),
    ).rejects.toBeInstanceOf(AgentLegacyAccessError);
    expect(harness.sdk.closeStreamWithDevice).not.toHaveBeenCalled();
  });

  it("should not run the hook when the removal is refused", async () => {
    const harness = createAgentSession();
    harness.sdk.getApplicationStream.mockResolvedValue(buildStream([buildMember(), agentMember()]));
    const beforeClosing = jest.fn<Promise<void>, []>().mockResolvedValue(undefined);

    await expect(
      removeAgentFromApp18(harness.dependencies, {
        identity: harness.identity,
        agentPublicKey: AGENT_PUBKEY,
        beforeClosing,
      }),
    ).rejects.toBeInstanceOf(AgentLegacyAccessError);
    expect(beforeClosing).not.toHaveBeenCalled();
  });
});
