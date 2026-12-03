import {
  AGENT_OBJECT_PATH,
  AGENT_PUBKEY,
  agentMember,
  agentStream,
  createAgentSession,
} from "../__tests__/agentTestKit";
import { buildMember } from "../__tests__/identityTestKit";
import { AgentApp16AccessError, AgentLegacyAccessError } from "../errors";
import { agentRestoreOffer, removeAgentAccess } from "./agentRemoval";

const STREAM_PATH = `${AGENT_OBJECT_PATH}/0'`;

function setup(hasMember: boolean | undefined) {
  const open = agentStream(STREAM_PATH);
  const harness = createAgentSession([[open], [{ ...open, closed: true }]]);
  const app16 = {
    hasMember: jest.fn<Promise<boolean | undefined>, [string]>().mockResolvedValue(hasMember),
    removeMember: jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined),
  };
  return { ...harness, app16, deps: { store: harness.store, session: harness.session, app16 } };
}

describe("removeAgentAccess", () => {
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
