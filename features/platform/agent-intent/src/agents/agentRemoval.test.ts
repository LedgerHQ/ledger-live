import {
  AGENT_OBJECT_PATH,
  AGENT_PUBKEY,
  agentMember,
  agentStream,
  createAgentSession,
} from "../__tests__/agentTestKit";
import { buildMember } from "../__tests__/identityTestKit";
import {
  AgentAccessPendingError,
  AgentApp16AccessError,
  AgentEnrollmentInProgressError,
  AgentLegacyAccessError,
  AgentStreamStillOpenError,
} from "../errors";
import { agentOperation } from "../internals/agentOperations";
import { agentRestoreOffer, removeAgentAccess } from "./agentRemoval";

const STREAM_PATH = `${AGENT_OBJECT_PATH}/0'`;

function setup(hasMember: boolean | undefined) {
  const open = agentStream(STREAM_PATH);
  const harness = createAgentSession([[open], [{ ...open, closed: true }]]);
  const app16 = {
    hasMember: jest.fn<Promise<boolean | undefined>, [string]>().mockResolvedValue(hasMember),
    removeMember: jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined),
  };
  const possibleCommits = {
    mark: jest.fn().mockResolvedValue(undefined),
    forget: jest.fn().mockResolvedValue(undefined),
    hasAccountAccessForAgent: jest.fn().mockResolvedValue(false),
    hasForAgent: jest.fn().mockResolvedValue(false),
    hasUnlistedStreamForAgent: jest.fn().mockResolvedValue(false),
    forgetAgent: jest.fn().mockResolvedValue(undefined),
  };
  return {
    ...harness,
    app16,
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
    app16.removeMember.mockImplementation(async () => void order.push("app16"));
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
