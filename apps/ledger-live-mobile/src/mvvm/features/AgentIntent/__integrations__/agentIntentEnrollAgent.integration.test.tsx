import React from "react";
import { Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { act, render, screen } from "@tests/test-renderer";
import { server } from "@tests/server";
import {
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import {
  mockAgentIntentIdentityRecord,
  mockApp18Identity,
} from "@domain/entity-agent-intent-identity/schema.mock";
import {
  agentIntentEnvironmentOfSession,
  createAgentEnrollment,
  validateAgentLink,
  type AgentEnrollment,
  type AgentLinkRequest,
} from "@features/platform-agent-intent";
import type { TrustchainSession } from "@features/platform-intent-wallet-sync";
import { setTrustchain } from "@ledgerhq/ledger-key-ring-protocol/store";
import { ScreenName } from "~/const";
import agentIntentHandlers from "~/mocks/agentIntent/handler";
import { appConfig, appConfigSession } from "~/setup";
import { ensureApp18IdentityOnSession } from "../agents/ensureApp18IdentityOnSession";
import { AgentIntentEnrollmentScreen } from "../screens/AgentIntentEnrollment";
import type { AgentIntentNavigatorParamList } from "../types";

jest.mock("@features/platform-agent-intent", () => ({
  ...jest.requireActual("@features/platform-agent-intent"),
  validateAgentLink: jest.fn(),
  createAgentEnrollment: jest.fn(),
}));

const mockSession = { deviceId: "compat-1" } as TrustchainSession;
const mockProgress = {
  during: <T,>(_activity: unknown, task: () => Promise<T>) => task(),
  show: jest.fn(),
};

jest.mock("../agents/ensureApp18IdentityOnSession", () => ({
  ensureApp18IdentityOnSession: jest.fn(),
}));

jest.mock("LLM/features/Contacts/components/ContactsLedgerSyncActivationDrawer", () => ({
  ContactsLedgerSyncActivationDrawer: ({ isOpen }: Readonly<{ isOpen: boolean }>) => {
    const { Text: MockText } = jest.requireActual("react-native");
    return isOpen ? <MockText>Turn on Ledger Sync</MockText> : null;
  },
}));

jest.mock("../agents/useAgentDeviceStep", () => ({
  useAgentDeviceStep: () => ({
    runOnDevice: (
      work: (session: TrustchainSession, progress: typeof mockProgress) => Promise<unknown>,
    ) => work(mockSession, mockProgress),
    deviceStep: null,
  }),
}));

const Stack = createNativeStackNavigator<AgentIntentNavigatorParamList>();
const ENVIRONMENT = agentIntentEnvironmentOfSession(appConfigSession);
const IDENTITY = mockAgentIntentIdentityRecord();
const AGENT_KEY = `03${"ab".repeat(32)}`;
const LEDGER_SYNC = {
  rootId: "ledger-sync-root",
  applicationPath: "m/0'/16'/0'",
  walletSyncEncryptionKey: "key",
};

const LINK = {
  v: "2",
  publicKey: AGENT_KEY,
  name: "Portfolio Bot",
  description: "Proposes portfolio operations.",
  source: "hermes",
  expiresAt: "2099-01-01T00:00:00.000Z",
  signature: "3045",
};

const SIGNED_REQUEST: AgentLinkRequest = {
  ...LINK,
  version: "2",
  source: "hermes",
  channel: { environment: ENVIRONMENT, hostPublicKey: `02${"cd".repeat(32)}` },
};

function fakeEnrollment(): jest.Mocked<AgentEnrollment> {
  return {
    request: SIGNED_REQUEST,
    connect: jest.fn().mockResolvedValue(undefined),
    runDeviceSteps: jest.fn().mockResolvedValue({
      app18: { trustchainId: IDENTITY.trustchain?.rootId, streamPath: "m/0'/18'/0'/1'" },
    }),
    saveProfile: jest.fn().mockResolvedValue(undefined),
    deliver: jest.fn().mockResolvedValue(undefined),
    reject: jest.fn().mockResolvedValue(undefined),
    close: jest.fn(),
  };
}

function AgentsScreen() {
  return <Text>Agents</Text>;
}

async function openEnrollment({
  withIdentity,
  withLedgerSync = true,
  link = LINK,
}: Readonly<{ withIdentity: boolean; withLedgerSync?: boolean; link?: typeof LINK }>) {
  const rendered = render(
    <Stack.Navigator initialRouteName={ScreenName.AgentIntentEnrollment}>
      <Stack.Screen name={ScreenName.AgentIntent} component={AgentsScreen} />
      <Stack.Screen
        name={ScreenName.AgentIntentEnrollment}
        component={AgentIntentEnrollmentScreen}
        initialParams={link}
      />
    </Stack.Navigator>,
  );
  await act(async () => {
    rendered.store.dispatch(importAgentIntentIdentity(undefined));
    if (withLedgerSync) rendered.store.dispatch(setTrustchain(LEDGER_SYNC));
    if (withIdentity) {
      rendered.store.dispatch(
        setAgentIntentIdentityRecord({ environment: ENVIRONMENT, record: IDENTITY }),
      );
    }
  });
  await screen.findByText("Portfolio Bot");
  return rendered;
}

describe("Agent Intent agent enrollment", () => {
  const initialMswEnabled = process.env.MSW_ENABLED;
  let enrollment: jest.Mocked<AgentEnrollment>;

  beforeEach(() => {
    process.env.MSW_ENABLED = "true";
    server.use(...agentIntentHandlers);
    enrollment = fakeEnrollment();
    jest.mocked(ensureApp18IdentityOnSession).mockReset();
    jest.mocked(createAgentEnrollment).mockReset().mockReturnValue(enrollment);
    jest
      .mocked(validateAgentLink)
      .mockReset()
      .mockReturnValue({ status: "valid", request: SIGNED_REQUEST });
  });

  afterAll(() => {
    process.env.MSW_ENABLED = initialMswEnabled;
  });

  it("should add this wallet to Agent Intent on the device during its first enrollment", async () => {
    const created = mockApp18Identity();
    jest.mocked(ensureApp18IdentityOnSession).mockResolvedValue(created);
    const { user } = await openEnrollment({ withIdentity: false });

    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));

    expect(
      await screen.findByText("The encrypted result was delivered and acknowledged by your agent."),
    ).toBeVisible();
    expect(ensureApp18IdentityOnSession).toHaveBeenCalledWith(
      expect.objectContaining(mockSession),
      expect.objectContaining({ persist: expect.any(Function) }),
    );
    expect(enrollment.runDeviceSteps).toHaveBeenCalledWith(
      expect.objectContaining(mockSession),
      expect.objectContaining({ identity: created }),
    );
  });

  it("should turn on Ledger Sync before the first enrollment when it is off", async () => {
    const { user } = await openEnrollment({ withIdentity: false, withLedgerSync: false });

    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));

    expect(await screen.findByText("Turn on Ledger Sync")).toBeVisible();
    expect(screen.getByTestId("agent-intent-enrollment-approve")).toBeVisible();
    expect(ensureApp18IdentityOnSession).not.toHaveBeenCalled();
    expect(enrollment.runDeviceSteps).not.toHaveBeenCalled();
  });

  it("should refuse a recovery while the wallet has no Agent Intent identity", async () => {
    jest.mocked(validateAgentLink).mockReturnValue({
      status: "valid",
      request: {
        ...SIGNED_REQUEST,
        version: "3",
        recovery: true,
        source: "hermes",
        previousTrustchainId: "lost-trustchain",
      },
    });
    const { user } = await openEnrollment({ withIdentity: false, link: { ...LINK, v: "3" } });

    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));

    expect(
      await screen.findByText(/This recovery link belongs to a different Agent Intent Trustchain/),
    ).toBeVisible();
    expect(ensureApp18IdentityOnSession).not.toHaveBeenCalled();
    expect(enrollment.runDeviceSteps).not.toHaveBeenCalled();
  });

  it("should add the agent on the device, save its profile and deliver the result", async () => {
    const { user } = await openEnrollment({ withIdentity: true });

    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));

    expect(
      await screen.findByText("The encrypted result was delivered and acknowledged by your agent."),
    ).toBeVisible();
    expect(validateAgentLink).toHaveBeenCalledWith(LINK, ENVIRONMENT);
    expect(createAgentEnrollment).toHaveBeenCalledWith(
      expect.objectContaining({ relayBaseUrl: appConfig.trustchainApiBaseUrl }),
      SIGNED_REQUEST,
    );
    expect(enrollment.connect).toHaveBeenCalledTimes(1);
    expect(enrollment.runDeviceSteps).toHaveBeenCalledWith(
      expect.objectContaining(mockSession),
      expect.objectContaining({
        identity: IDENTITY,
        environment: ENVIRONMENT,
        app16: "unknown",
        onAgentRegistered: expect.any(Function),
      }),
    );
    expect(ensureApp18IdentityOnSession).not.toHaveBeenCalled();
    expect(enrollment.saveProfile).toHaveBeenCalledWith({
      iconRef: expect.stringMatching(/^agent-mark:v1:\d+:\d+$/),
    });
    expect(enrollment.deliver).toHaveBeenCalledTimes(1);
  });

  it("should refuse a link whose signature does not check out", async () => {
    jest.mocked(validateAgentLink).mockReturnValue({
      status: "invalid",
      reason: "invalid-signature",
      message: "This enrollment link has been changed or is not authentic.",
    });
    render(
      <Stack.Navigator>
        <Stack.Screen
          name={ScreenName.AgentIntentEnrollment}
          component={AgentIntentEnrollmentScreen}
          initialParams={LINK}
        />
      </Stack.Navigator>,
    );

    expect(await screen.findByText("Agent link not valid")).toBeVisible();
  });

  it("should tell the agent it was rejected when the agents list does not show it", async () => {
    const { user } = await openEnrollment({ withIdentity: true });

    await user.press(screen.getByTestId("agent-intent-enrollment-reject"));

    expect(await screen.findByText("Agents")).toBeVisible();
    expect(enrollment.reject).toHaveBeenCalledWith({ app18: "missing", app16: "unknown" });
    expect(enrollment.runDeviceSteps).not.toHaveBeenCalled();
  });
});
