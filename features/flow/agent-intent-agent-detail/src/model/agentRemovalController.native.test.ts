import type { AgentPubkey } from "@domain/entity-agent-intent";
import { mockAgentProfileRecord } from "@domain/entity-agent-intent/schema.mock";
import { createAgentRemovalController } from "./agentRemovalController";
import { ACCESS_STEP, progressOnReopen } from "./agentRemovalProgress";
import type { RemoveAgentAccess } from "./ports";

const { agentPubkey } = mockAgentProfileRecord();

class AgentApp16AccessError extends Error {
  override name = "AgentApp16AccessError";
}

function controllerWith({
  removeAgentAccess = jest.fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>(),
  deleteAgentProfile = jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined),
}: Readonly<{
  removeAgentAccess?: RemoveAgentAccess;
  deleteAgentProfile?: (agentPubkey: AgentPubkey) => Promise<void>;
}> = {}) {
  return createAgentRemovalController({ agentPubkey, removeAgentAccess, deleteAgentProfile });
}

describe("createAgentRemovalController", () => {
  it("should go to the second step with what the device says it removed", async () => {
    const removeAgentAccess = jest
      .fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>()
      .mockResolvedValue({ accountAccessRemoved: false, closedPaths: [] });

    await expect(controllerWith({ removeAgentAccess }).removeAccess(false)).resolves.toEqual({
      step: "finish",
      accountAccessRemoved: false,
    });
    expect(removeAgentAccess).toHaveBeenCalledWith({
      agentPublicKey: agentPubkey,
      withoutAccountAccess: false,
    });
  });

  it("should ask to confirm the agent never had account access when it cannot be read", async () => {
    const removeAgentAccess = jest
      .fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>()
      .mockRejectedValue(new AgentApp16AccessError("Ledger Sync is off"));

    await expect(controllerWith({ removeAgentAccess }).removeAccess(false)).resolves.toEqual({
      step: "account-access-unknown",
      confirmed: false,
    });
  });

  it("should fail the access removal when account access stays unreadable after the confirmation", async () => {
    const removeAgentAccess = jest
      .fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>()
      .mockRejectedValue(new AgentApp16AccessError("Ledger Sync is off"));

    await expect(controllerWith({ removeAgentAccess }).removeAccess(true)).resolves.toEqual({
      step: "access-failed",
      withoutAccountAccess: true,
    });
  });

  it.each([true, false])(
    "should tell a refusal on the device from a failure (withoutAccountAccess: %s)",
    async withoutAccountAccess => {
      const refusal = Object.assign(new Error("Refused"), { name: "UserRefusedOnDevice" });
      const removeAgentAccess = jest
        .fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>()
        .mockRejectedValue(refusal);

      await expect(
        controllerWith({ removeAgentAccess }).removeAccess(withoutAccountAccess),
      ).resolves.toEqual({ step: "access-rejected", withoutAccountAccess });
    },
  );

  it("should fail the access removal on any other error", async () => {
    const removeAgentAccess = jest
      .fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>()
      .mockRejectedValue(new Error("Device disconnected"));

    await expect(controllerWith({ removeAgentAccess }).removeAccess(false)).resolves.toEqual({
      step: "access-failed",
      withoutAccountAccess: false,
    });
  });

  it("should end the removal once the profile is deleted", async () => {
    const deleteAgentProfile = jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined);

    await expect(controllerWith({ deleteAgentProfile }).deleteProfile(true)).resolves.toEqual({
      step: "removed",
    });
    expect(deleteAgentProfile).toHaveBeenCalledWith(agentPubkey);
  });

  it("should keep what the access removal did when the profile deletion fails", async () => {
    const deleteAgentProfile = jest
      .fn<Promise<void>, [string]>()
      .mockRejectedValue(new Error("Boom"));

    await expect(controllerWith({ deleteAgentProfile }).deleteProfile(false)).resolves.toEqual({
      step: "profile-failed",
      accountAccessRemoved: false,
    });
  });
});

describe("progressOnReopen", () => {
  it("should resume a removal whose access is already removed", () => {
    const finish = { step: "finish", accountAccessRemoved: true } as const;

    expect(progressOnReopen(finish)).toBe(finish);
  });

  it.each(["access-rejected", "access-failed"] as const)(
    "should start again a removal left at %s",
    step => {
      expect(progressOnReopen({ step, withoutAccountAccess: false })).toBe(ACCESS_STEP);
    },
  );
});
