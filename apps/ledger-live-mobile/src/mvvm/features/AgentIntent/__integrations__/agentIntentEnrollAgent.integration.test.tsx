import React from "react";
import { Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { act, render, screen } from "@tests/test-renderer";
import { server } from "@tests/server";
import {
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import {
  agentIntentEnvironmentOfSession,
  createAgentEnrollment,
  validateAgentLink,
  type AgentEnrollment,
  type AgentLinkRequest,
} from "@features/platform-agent-intent";
import type { TrustchainSession } from "@features/platform-intent-wallet-sync";
import { ScreenName } from "~/const";
import agentIntentHandlers from "~/mocks/agentIntent/handler";
import { appConfig, appConfigSession } from "~/setup";
import { AgentIntentEnrollmentScreen } from "../screens/AgentIntentEnrollment";
import type { AgentIntentNavigatorParamList } from "../types";

jest.mock("@features/platform-agent-intent", () => ({
  ...jest.requireActual("@features/platform-agent-intent"),
  validateAgentLink: jest.fn(),
  createAgentEnrollment: jest.fn(),
}));

const mockSession = { deviceId: "compat-1" } as TrustchainSession;

jest.mock("../agents/useAgentDeviceStep", () => ({
  useAgentDeviceStep: () => ({
    runOnDevice: (work: (session: TrustchainSession) => Promise<unknown>) => work(mockSession),
    deviceStep: null,
  }),
}));

const Stack = createNativeStackNavigator<AgentIntentNavigatorParamList>();
const ENVIRONMENT = agentIntentEnvironmentOfSession(appConfigSession);
const IDENTITY = mockAgentIntentIdentityRecord();
const AGENT_KEY = `03${"ab".repeat(32)}`;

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

async function openEnrollment({ withIdentity }: Readonly<{ withIdentity: boolean }>) {
  const rendered = render(
    <Stack.Navigator initialRouteName={ScreenName.AgentIntentEnrollment}>
      <Stack.Screen name={ScreenName.AgentIntent} component={AgentsScreen} />
      <Stack.Screen
        name={ScreenName.AgentIntentEnrollment}
        component={AgentIntentEnrollmentScreen}
        initialParams={LINK}
      />
    </Stack.Navigator>,
  );
  await act(async () => {
    rendered.store.dispatch(importAgentIntentIdentity(undefined));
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
    jest.mocked(createAgentEnrollment).mockReset().mockReturnValue(enrollment);
    jest
      .mocked(validateAgentLink)
      .mockReset()
      .mockReturnValue({ status: "valid", request: SIGNED_REQUEST });
  });

  afterAll(() => {
    process.env.MSW_ENABLED = initialMswEnabled;
  });

  it("should not offer to approve the agent while the wallet has no Agent Intent identity", async () => {
    await openEnrollment({ withIdentity: false });

    expect(screen.getByText("Approving agents in Ledger Wallet is coming soon.")).toBeVisible();
    expect(createAgentEnrollment).not.toHaveBeenCalled();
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
    expect(enrollment.runDeviceSteps).toHaveBeenCalledWith(mockSession, {
      identity: IDENTITY,
      environment: ENVIRONMENT,
      app16: "unknown",
    });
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
