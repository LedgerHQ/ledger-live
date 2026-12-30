import {
  AGENT_PUBKEY,
  DEVICE_ID,
  agentKey,
  agentMember,
  createAgentSession,
} from "../__tests__/agentTestKit";
import { AgentAccountAccessIncompleteError, App16ContextError } from "../errors";
import type { LedgerSyncContext } from "../agents/agentAccess";
import { grantApp16Access } from "./app16AgentAccess";

const ledgerSync: LedgerSyncContext = {
  rootId: "root-1",
  applicationPath: "m/0'/16'/0'",
  environment: "production",
};
const app18 = { rootId: "root-1", environment: "production" } as const;
// The listed agent, as the grant added it.
const app16Agent = agentMember({ permissions: 0xfffffffb });

describe("grantApp16Access", () => {
  it("should add the agent to the latest Ledger Sync stream and report the path the SDK used", async () => {
    const { session, sdk, callbacks, identity } = createAgentSession();

    const { access, holdsName } = await grantApp16Access(session, {
      ledgerSync,
      app18,
      agent: agentKey,
      identity,
    });

    expect(access).toEqual({
      mode: "direct-app16-key-reader",
      environment: "production",
      trustchainId: "root-1",
      applicationPath: "m/0'/16'/1'",
    });
    expect(holdsName).toBe(true);
    expect(sdk.addMemberToApplicationWithDevice).toHaveBeenCalledTimes(1);
    expect(sdk.addMemberToApplicationWithDevice).toHaveBeenCalledWith(
      DEVICE_ID,
      { rootId: "root-1", applicationPath: "m/0'/16'/0'", walletSyncEncryptionKey: "" },
      { id: AGENT_PUBKEY, name: "Portfolio Bot", permissions: 0xfffffffb },
      callbacks,
    );
  });

  it("should accept the same trustchain whatever the case of its root", async () => {
    const { session, identity } = createAgentSession();

    await expect(
      grantApp16Access(session, {
        ledgerSync: { ...ledgerSync, rootId: "ROOT-1" },
        app18,
        agent: agentKey,
        identity,
      }),
    ).resolves.toMatchObject({ access: { trustchainId: "ROOT-1" } });
  });

  it.each([
    ["a context that is not an App-16 stream", { ...ledgerSync, applicationPath: "m/0'/18'/0'" }],
    ["another trustchain than Agent Intent's", { ...ledgerSync, rootId: "root-2" }],
    ["another environment than Agent Intent's", { ...ledgerSync, environment: "staging" as const }],
  ])("should refuse %s before the device", async (_label, context) => {
    const { session, sdk, identity } = createAgentSession();

    await expect(
      grantApp16Access(session, { ledgerSync: context, app18, agent: agentKey, identity }),
    ).rejects.toBeInstanceOf(App16ContextError);
    expect(sdk.addMemberToApplicationWithDevice).not.toHaveBeenCalled();
  });

  it.each([
    [
      "a newer generation without the agent",
      [
        { path: "m/0'/16'/1'", members: [app16Agent], closed: false },
        { path: "m/0'/16'/2'", members: [], closed: false },
      ],
    ],
    [
      "the granted generation closed",
      [{ path: "m/0'/16'/1'", members: [app16Agent], closed: true }],
    ],
    [
      "the granted generation without the agent",
      [{ path: "m/0'/16'/1'", members: [], closed: false }],
    ],
    [
      "the agent without the key-reader permissions",
      [{ path: "m/0'/16'/1'", members: [agentMember()], closed: false }],
    ],
    [
      "the agent with the OWNER permissions",
      [{ path: "m/0'/16'/1'", members: [agentMember({ permissions: 0xffffffff })], closed: false }],
    ],
  ])("should refuse a grant when the Ledger Sync listing shows %s", async (_label, streams) => {
    const { session, sdk, identity } = createAgentSession();
    sdk.getStreams.mockImplementation(async (...[, , { pathPrefix }]) =>
      pathPrefix === "m/0'/16'/" ? streams : [],
    );

    await expect(
      grantApp16Access(session, { ledgerSync, app18, agent: agentKey, identity }),
    ).rejects.toBeInstanceOf(AgentAccountAccessIncompleteError);
  });

  it("should read the Ledger Sync streams with the App-18 credentials, ignoring permissions", async () => {
    const { session, sdk, identity } = createAgentSession();

    await grantApp16Access(session, { ledgerSync, app18, agent: agentKey, identity });

    expect(sdk.getStreams).toHaveBeenCalledWith(
      expect.objectContaining({ rootId: "root-1" }),
      identity.memberCredentials,
      { pathPrefix: "m/0'/16'/", ignorePermissionsChecks: true },
    );
  });

  it("should accept the agent's permissions read back as a signed number", async () => {
    const { session, sdk, identity } = createAgentSession();
    sdk.getStreams.mockImplementation(async (...[, , { pathPrefix }]) =>
      pathPrefix === "m/0'/16'/"
        ? [{ path: "m/0'/16'/1'", members: [agentMember({ permissions: -5 })], closed: false }]
        : [],
    );

    await expect(
      grantApp16Access(session, { ledgerSync, app18, agent: agentKey, identity }),
    ).resolves.toMatchObject({ access: { applicationPath: "m/0'/16'/1'" } });
  });

  it.each([
    ["the given name", "Portfolio Bot", true],
    ["the given name, read back without its byte order mark", "\uFEFFPortfolio Bot", true],
    ["another name", "Rebalancer", false],
  ])(
    "should report whether Ledger Sync holds the agent under %s",
    async (_label, name, holdsName) => {
      const { session, sdk, identity } = createAgentSession();
      sdk.getStreams.mockImplementation(async (...[, , { pathPrefix }]) =>
        pathPrefix === "m/0'/16'/"
          ? [{ path: "m/0'/16'/1'", members: [app16Agent], closed: false }]
          : [],
      );

      await expect(
        grantApp16Access(session, { ledgerSync, app18, agent: { ...agentKey, name }, identity }),
      ).resolves.toMatchObject({ holdsName });
    },
  );

  it("should report the latest Ledger Sync generation when another member rotated it with the agent", async () => {
    const { session, sdk, identity } = createAgentSession();
    sdk.getStreams.mockImplementation(async (...[, , { pathPrefix }]) =>
      pathPrefix === "m/0'/16'/"
        ? [
            { path: "m/0'/16'/1'", members: [app16Agent], closed: true },
            { path: "m/0'/16'/2'", members: [app16Agent], closed: false },
          ]
        : [],
    );

    await expect(
      grantApp16Access(session, { ledgerSync, app18, agent: agentKey, identity }),
    ).resolves.toMatchObject({ access: { applicationPath: "m/0'/16'/2'" } });
  });
});
