import React from "react";
import { Pressable, Text } from "react-native";
import { http, HttpResponse } from "msw";
import { useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { render, screen, waitFor } from "@tests/test-renderer";
import { server } from "@tests/server";
import { ScreenName } from "~/const";
import agentIntentHandlers from "~/mocks/agentIntent/handler";
import { agentProfiles } from "~/mocks/agentIntent/data";
import { AGENT_INTENT_MOCK_BFF_URL } from "../agentIntentBffUrl";
import { AgentIntentAgentScreen } from "../screens/AgentIntentAgent";
import type {
  AgentAccessRemovalResult,
  RemoveAgentAccess,
} from "../screens/AgentIntentAgent/useAgentIntentAgentRemoval";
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

const Stack = createNativeStackNavigator<AgentIntentNavigatorParamList>();
const [oscar] = agentProfiles;
const PROFILE_URL = `${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles/:agentPubkey`;
const ACCESS_REMOVED: AgentAccessRemovalResult = {
  accountAccessRemoved: true,
  closedPaths: ["/18/agent"],
};

class AgentApp16AccessError extends Error {
  override name = "AgentApp16AccessError";
}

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

async function openAgent(removeAgentAccess?: RemoveAgentAccess) {
  const rendered = render(
    <Stack.Navigator>
      <Stack.Screen name={ScreenName.AgentIntent} component={AgentsScreen} />
      <Stack.Screen name={ScreenName.AgentIntentAgent}>
        {() => <AgentIntentAgentScreen removeAgentAccess={removeAgentAccess} />}
      </Stack.Screen>
    </Stack.Navigator>,
  );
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

  it("should show the access removal in progress", async () => {
    const user = await startRemoval(() => new Promise<never>(() => undefined));

    await user.press(screen.getByText("Remove access"));

    expect(await screen.findByText("Removing this agent’s access…")).toBeVisible();
    expect(screen.queryByText("Cancel")).toBeNull();
  });

  it("should say when the agent had no account access to remove", async () => {
    const user = await startRemoval(async () => ({
      ...ACCESS_REMOVED,
      accountAccessRemoved: false,
    }));

    await user.press(screen.getByText("Remove access"));

    expect(
      await screen.findByText(
        "Your agent’s Agent Intent access has been removed. Tap “Finish removal” to delete its profile.",
      ),
    ).toBeVisible();
  });

  it("should remove the access without account access only once the user confirms it never had any", async () => {
    const removeAgentAccess = jest
      .fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>()
      .mockRejectedValueOnce(new AgentApp16AccessError("Ledger Sync is off"))
      .mockResolvedValue({ ...ACCESS_REMOVED, accountAccessRemoved: false });
    const user = await startRemoval(removeAgentAccess);
    await user.press(screen.getByText("Remove access"));

    expect(await screen.findByText(/Couldn’t check account access/)).toBeVisible();
    await user.press(screen.getByText("Remove access"));
    expect(removeAgentAccess).toHaveBeenCalledTimes(1);

    await user.press(screen.getByText("This agent never had access to my accounts"));
    await user.press(screen.getByText("Remove access"));

    expect(await screen.findByText("Remove Oscar’s agent? (step 2/2)")).toBeVisible();
    expect(removeAgentAccess).toHaveBeenLastCalledWith({
      agentPublicKey: oscar.agentPubkey,
      withoutAccountAccess: true,
    });
  });

  it("should offer to retry when removing the access fails", async () => {
    const removeAgentAccess = jest
      .fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>()
      .mockRejectedValueOnce(new Error("Device disconnected"))
      .mockResolvedValue(ACCESS_REMOVED);
    const user = await startRemoval(removeAgentAccess);
    await user.press(screen.getByText("Remove access"));

    expect(
      await screen.findByText(
        "Removing access failed. The profile was kept; retry to remove access and delete it.",
      ),
    ).toBeVisible();
    await user.press(screen.getByText("Retry"));

    expect(await screen.findByText("Remove Oscar’s agent? (step 2/2)")).toBeVisible();
    expect(removeAgentAccess).toHaveBeenCalledTimes(2);
  });

  it("should retry only the profile deletion when it fails", async () => {
    deleteProfile.mockImplementationOnce(() =>
      HttpResponse.json({ message: "Boom", type: null }, { status: 500 }),
    );
    const removeAgentAccess = jest.fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>(
      async () => ACCESS_REMOVED,
    );
    const user = await startRemoval(removeAgentAccess);
    await user.press(screen.getByText("Remove access"));
    await user.press(await screen.findByText("Finish removal"));

    expect(
      await screen.findByText(
        "Deleting the profile failed. Agent access is removed; retry deletes only the profile.",
      ),
    ).toBeVisible();
    await user.press(screen.getByText("Retry"));

    expect(await screen.findByText("Open the agent")).toBeVisible();
    expect(deleteProfile).toHaveBeenCalledTimes(2);
    expect(removeAgentAccess).toHaveBeenCalledTimes(1);
  });

  it("should resume at the second step when the user comes back to a removal", async () => {
    const removeAgentAccess = jest.fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>(
      async () => ACCESS_REMOVED,
    );
    const user = await startRemoval(removeAgentAccess);
    await user.press(screen.getByText("Remove access"));
    await user.press(await screen.findByText("Cancel"));
    await waitFor(() => expect(screen.queryByTestId("removal-sheet-open")).toBeNull());

    await user.press(screen.getByText("Remove agent"));

    expect(screen.getByText("Remove Oscar’s agent? (step 2/2)")).toBeVisible();
    expect(removeAgentAccess).toHaveBeenCalledTimes(1);
  });

  it("should start again from the first step after the user cancels it", async () => {
    const user = await startRemoval(async () => ACCESS_REMOVED);

    await user.press(screen.getByText("Cancel"));
    await waitFor(() => expect(screen.queryByTestId("removal-sheet-open")).toBeNull());
    await user.press(screen.getByText("Remove agent"));

    expect(screen.getByText("Remove Oscar’s agent? (step 1/2)")).toBeVisible();
  });
});
