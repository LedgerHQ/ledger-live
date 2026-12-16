import React from "react";
import { Pressable, Text } from "react-native";
import { http, HttpResponse } from "msw";
import { useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { act, render, screen } from "@tests/test-renderer";
import { server } from "@tests/server";
import {
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import type {
  AgentAccessRemovalResult,
  RemoveAgentAccess,
} from "@features/flow-agent-intent-agent-detail";
import {
  agentIntentEnvironmentOfSession,
  removeAgentAccess as removeAgentAccessOnDevice,
} from "@features/platform-agent-intent";
import type { TrustchainSession } from "@features/platform-intent-wallet-sync";
import { ScreenName } from "~/const";
import agentIntentHandlers from "~/mocks/agentIntent/handler";
import { agentProfiles } from "~/mocks/agentIntent/data";
import { appConfigSession } from "~/setup";
import { AGENT_INTENT_MOCK_BFF_URL } from "../agentIntentBffUrl";
import { possibleCommitStore } from "../agents/possibleCommitStore";
import { AgentIntentAgentScreen } from "../screens/AgentIntentAgent";
import type { AgentIntentNavigatorParamList } from "../types";

jest.mock("@shared/ui-queued-bottom-sheet", () => {
  const { View } = require("react-native");
  return {
    ...jest.requireActual("@shared/ui-queued-bottom-sheet"),
    QueuedBottomSheet: ({
      children,
      isRequestingToBeOpened,
    }: {
      children: React.ReactNode;
      isRequestingToBeOpened: boolean;
    }) => (isRequestingToBeOpened ? <View testID="removal-sheet-open">{children}</View> : null),
  };
});
jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const { View } = require("react-native");
  return {
    ...jest.requireActual("@ledgerhq/lumen-ui-rnative"),
    BottomSheetScrollView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    BottomSheetHeader: () => null,
  };
});

jest.mock("@features/platform-agent-intent", () => ({
  ...jest.requireActual("@features/platform-agent-intent"),
  removeAgentAccess: jest.fn(),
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
const [oscar] = agentProfiles;
const PROFILE_URL = `${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles/:agentPubkey`;
const ACCESS_REMOVED: AgentAccessRemovalResult = {
  accountAccessRemoved: true,
  closedPaths: ["/18/agent"],
};

const deleteProfile = jest.fn<Response, [{ params: Record<string, unknown> }]>();

function AgentsScreen() {
  const navigation = useNavigation<{ navigate: (name: string, params: object) => void }>();
  return (
    <Pressable
      onPress={() =>
        navigation.navigate(ScreenName.AgentIntentAgent, { agentPubkey: oscar.agentPubkey })
      }
    >
      <Text>Open the agent</Text>
    </Pressable>
  );
}

async function openAgent(removeAgentAccess?: RemoveAgentAccess, withIdentity = false) {
  const rendered = render(
    <Stack.Navigator>
      <Stack.Screen name={ScreenName.AgentIntent} component={AgentsScreen} />
      <Stack.Screen name={ScreenName.AgentIntentAgent}>
        {() => <AgentIntentAgentScreen removeAgentAccess={removeAgentAccess} />}
      </Stack.Screen>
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
  await rendered.user.press(screen.getByText("Open the agent"));
  await screen.findByText("About this agent");
  return rendered;
}

async function startRemoval(removeAgentAccess: RemoveAgentAccess) {
  const { user } = await openAgent(removeAgentAccess);
  await user.press(screen.getByText("Remove agent"));
  return user;
}

describe("Agent Intent agent removal", () => {
  const initialMswEnabled = process.env.MSW_ENABLED;

  beforeEach(() => {
    process.env.MSW_ENABLED = "true";
    deleteProfile.mockReset().mockImplementation(() => new HttpResponse(null, { status: 204 }));
    server.use(...agentIntentHandlers, http.delete(PROFILE_URL, deleteProfile));
  });

  afterAll(() => {
    process.env.MSW_ENABLED = initialMswEnabled;
  });

  it("should not offer to remove the agent while the app cannot remove its access", async () => {
    await openAgent();

    expect(screen.queryByText("Remove agent")).toBeNull();
  });

  it("should remove the agent's access, then its profile, and go back to the agents", async () => {
    const removeAgentAccess = jest.fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>(
      async () => ACCESS_REMOVED,
    );
    const user = await startRemoval(removeAgentAccess);

    expect(screen.getByText("Remove Oscar’s agent? (step 1/2)")).toBeVisible();
    await user.press(screen.getByText("Remove access"));

    expect(await screen.findByText("Remove Oscar’s agent? (step 2/2)")).toBeVisible();
    expect(
      screen.getByText(
        "Your agent’s read access to your accounts and its Agent Intent access have been removed. Tap “Finish removal” to delete its profile.",
      ),
    ).toBeVisible();
    expect(removeAgentAccess).toHaveBeenCalledWith({
      agentPublicKey: oscar.agentPubkey,
      withoutAccountAccess: false,
    });
    expect(deleteProfile).not.toHaveBeenCalled();

    await user.press(screen.getByText("Finish removal"));

    expect(await screen.findByText("Open the agent")).toBeVisible();
    expect(deleteProfile).toHaveBeenCalledTimes(1);
    expect(deleteProfile.mock.calls[0][0].params.agentPubkey).toBe(oscar.agentPubkey);
  });

  it("should remove the access on the device with the wallet's Agent Intent identity", async () => {
    jest.mocked(removeAgentAccessOnDevice).mockResolvedValue(ACCESS_REMOVED);
    const { user } = await openAgent(undefined, true);

    await user.press(screen.getByText("Remove agent"));
    await user.press(screen.getByText("Remove access"));

    expect(await screen.findByText("Remove Oscar’s agent? (step 2/2)")).toBeVisible();
    expect(removeAgentAccessOnDevice).toHaveBeenCalledWith(
      {
        store: expect.objectContaining({ load: expect.any(Function) }),
        session: mockSession,
        app16: expect.objectContaining({
          hasMember: expect.any(Function),
          removeMember: expect.any(Function),
        }),
        possibleCommits: possibleCommitStore,
      },
      { identity: IDENTITY, agentPublicKey: oscar.agentPubkey, withoutAccountAccess: false },
    );
  });
});
