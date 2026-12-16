import { AGENT_PUBKEY, DEVICE_ID, agentKey, createAgentSession } from "../__tests__/agentTestKit";
import { App16ContextError } from "../errors";
import type { LedgerSyncContext } from "../agents/agentAccess";
import { grantApp16Access } from "./app16AgentAccess";

const ledgerSync: LedgerSyncContext = {
  rootId: "root-1",
  applicationPath: "m/0'/16'/0'",
  environment: "production",
};
const app18 = { rootId: "root-1", environment: "production" } as const;

describe("grantApp16Access", () => {
  it("should add the agent to the latest Ledger Sync stream and report the path the SDK used", async () => {
    const { session, sdk, callbacks } = createAgentSession();

    const access = await grantApp16Access(session, { ledgerSync, app18, agent: agentKey });

    expect(access).toEqual({
      mode: "direct-app16-key-reader",
      environment: "production",
      trustchainId: "root-1",
      applicationPath: "m/0'/16'/1'",
    });
    expect(sdk.addMemberToApplicationWithDevice).toHaveBeenCalledTimes(1);
    expect(sdk.addMemberToApplicationWithDevice).toHaveBeenCalledWith(
      DEVICE_ID,
      { rootId: "root-1", applicationPath: "m/0'/16'/0'", walletSyncEncryptionKey: "" },
      { id: AGENT_PUBKEY, name: "Portfolio Bot", permissions: 0xfffffffb },
      callbacks,
    );
  });

  it("should accept the same trustchain whatever the case of its root", async () => {
    const { session } = createAgentSession();

    await expect(
      grantApp16Access(session, {
        ledgerSync: { ...ledgerSync, rootId: "ROOT-1" },
        app18,
        agent: agentKey,
      }),
    ).resolves.toMatchObject({ trustchainId: "ROOT-1" });
  });

  it.each([
    ["a context that is not an App-16 stream", { ...ledgerSync, applicationPath: "m/0'/18'/0'" }],
    ["another trustchain than Agent Intent's", { ...ledgerSync, rootId: "root-2" }],
    ["another environment than Agent Intent's", { ...ledgerSync, environment: "staging" as const }],
  ])("should refuse %s before the device", async (_label, context) => {
    const { session, sdk } = createAgentSession();

    await expect(
      grantApp16Access(session, { ledgerSync: context, app18, agent: agentKey }),
    ).rejects.toBeInstanceOf(App16ContextError);
    expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
  });
});
