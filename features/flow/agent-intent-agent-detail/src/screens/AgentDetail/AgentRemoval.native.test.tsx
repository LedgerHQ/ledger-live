import React from "react";
import { act, fireEvent, screen, userEvent, waitFor } from "@testing-library/react-native";
import { BackHandler, type HardwareBackPressEvent } from "react-native";
import { http, HttpResponse } from "msw";
import { Spot } from "@ledgerhq/lumen-ui-rnative";
import {
  AGENT_INTENT_STATS_URL,
  AGENT_INTENTS_URL,
  AGENT_PROFILE_URL,
  agentIntentErrorResponse,
  listenToAgentIntentApi,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import {
  mockAgentIntentRecord,
  mockAgentIntentStats,
  mockAgentProfileRecord,
  mockSolanaSendOperation,
} from "@domain/entity-agent-intent/schema.mock";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { AgentDetail } from "./AgentDetail";
import type { AgentAccessRemovalResult, RemoveAgentAccess } from "../../model/ports";

jest.mock("@shared/ui-queued-bottom-sheet", () => {
  const { createElement } = jest.requireActual<typeof import("react")>("react");
  return {
    QueuedBottomSheet: ({
      children,
      isRequestingToBeOpened,
    }: {
      children: React.ReactNode;
      isRequestingToBeOpened: boolean;
    }) =>
      isRequestingToBeOpened
        ? createElement("View", { testID: "removal-sheet-open" }, children)
        : null,
    useBottomSheetBottomInset: () => 0,
    useBottomSheetBackgroundTone: () => undefined,
  };
});

const profile = mockAgentProfileRecord({
  profile: { name: "Oscar\u2019s agent", description: "Trades for Oscar.", source: "openclaw" },
});
const ACCESS_REMOVED: AgentAccessRemovalResult = {
  accountAccessRemoved: true,
  closedPaths: ["/18/agent"],
};

class AgentApp16AccessError extends Error {
  override name = "AgentApp16AccessError";
}

const refusedOnDevice = () =>
  Object.assign(new Error("Refused on the device"), { name: "UserRefusedOnDevice" });

const deleteProfile = jest.fn<Response, [{ params: Record<string, unknown> }]>();

const server = listenToAgentIntentApi();

const BACK_PRESS: HardwareBackPressEvent = { type: "hardwareBackPress", timeStamp: 0 };

function pressAndroidBack(): boolean | null | undefined {
  const [, onBackPress] = jest.mocked(BackHandler.addEventListener).mock.calls.at(-1) ?? [];
  let handled: boolean | null | undefined;
  act(() => {
    handled = onBackPress?.(BACK_PRESS);
  });
  return handled;
}

function mockRemoveAgentAccess() {
  return jest.fn<ReturnType<RemoveAgentAccess>, Parameters<RemoveAgentAccess>>();
}

async function startRemoval(removeAgentAccess: RemoveAgentAccess) {
  const onRemoved = jest.fn();
  renderWithProviders(
    <AgentDetail
      agentPubkey={profile.agentPubkey}
      onTitleChange={jest.fn()}
      onOpenIntent={jest.fn()}
      onCopyPrompt={jest.fn()}
      removal={{ removeAgentAccess, onRemoved }}
      trackUsdRates={jest.fn()}
    />,
  );
  const user = userEvent.setup();
  await user.press(await screen.findByText("Remove agent"));
  return { user, onRemoved };
}

describe("Agent removal (Native)", () => {
  beforeEach(() => {
    deleteProfile.mockReset().mockImplementation(() => new HttpResponse(null, { status: 204 }));
    server.use(
      http.get(AGENT_PROFILE_URL, () => HttpResponse.json(profile)),
      http.get(AGENT_INTENT_STATS_URL, () => HttpResponse.json(mockAgentIntentStats())),
      http.get(AGENT_INTENTS_URL, () =>
        HttpResponse.json([mockAgentIntentRecord({ intent: mockSolanaSendOperation() })]),
      ),
      http.delete(AGENT_PROFILE_URL, deleteProfile),
    );
  });

  it("should remove the agent's access, then its profile, and tell the app it is removed", async () => {
    const removeAgentAccess = mockRemoveAgentAccess().mockResolvedValue(ACCESS_REMOVED);
    const { user, onRemoved } = await startRemoval(removeAgentAccess);

    expect(screen.getByText("Remove Oscar\u2019s agent? (step 1/2)")).toBeVisible();
    await user.press(screen.getByText("Remove access"));

    expect(await screen.findByText("Remove Oscar\u2019s agent? (step 2/2)")).toBeVisible();
    expect(
      screen.getByText(
        "Your agent\u2019s read access to your accounts and its Agent Intent access have been removed. Tap \u201cFinish removal\u201d to delete its profile.",
      ),
    ).toBeVisible();
    expect(removeAgentAccess).toHaveBeenCalledWith({
      agentPublicKey: profile.agentPubkey,
      withoutAccountAccess: false,
    });
    expect(deleteProfile).not.toHaveBeenCalled();

    await user.press(screen.getByText("Finish removal"));

    await waitFor(() => expect(onRemoved).toHaveBeenCalledTimes(1));
    expect(deleteProfile).toHaveBeenCalledTimes(1);
    expect(deleteProfile.mock.calls[0][0].params.agentPubkey).toBe(profile.agentPubkey);
    expect(screen.queryByTestId("removal-sheet-open")).toBeNull();
  });

  it("should leave the screen to the device step while the access is being removed", async () => {
    const { user } = await startRemoval(() => new Promise<never>(() => undefined));

    await user.press(screen.getByText("Remove access"));

    await waitFor(() => expect(screen.queryByTestId("removal-sheet-open")).toBeNull());
  });

  it("should keep the agent screen on Android Back while the access is being removed", async () => {
    const { user } = await startRemoval(() => new Promise<never>(() => undefined));
    await user.press(screen.getByText("Remove access"));
    await waitFor(() => expect(screen.queryByTestId("removal-sheet-open")).toBeNull());

    expect(pressAndroidBack()).toBe(true);
  });

  it("should open the removal sheet again once the device step removed the access", async () => {
    let finishDeviceStep: ((result: AgentAccessRemovalResult) => void) | undefined;
    const { user } = await startRemoval(() => new Promise(resolve => (finishDeviceStep = resolve)));
    await user.press(screen.getByText("Remove access"));
    await waitFor(() => expect(screen.queryByTestId("removal-sheet-open")).toBeNull());

    act(() => finishDeviceStep?.(ACCESS_REMOVED));

    expect(await screen.findByText("Remove Oscar\u2019s agent? (step 2/2)")).toBeVisible();
  });

  it("should close only the removal sheet on Android Back when nothing is running", async () => {
    await startRemoval(mockRemoveAgentAccess());

    expect(pressAndroidBack()).toBe(true);
    expect(screen.queryByTestId("removal-sheet-open")).toBeNull();
  });

  it("should say when the agent had no account access to remove", async () => {
    const { user } = await startRemoval(
      mockRemoveAgentAccess().mockResolvedValue({ ...ACCESS_REMOVED, accountAccessRemoved: false }),
    );

    await user.press(screen.getByText("Remove access"));

    expect(
      await screen.findByText(
        "Your agent\u2019s Agent Intent access has been removed. Tap \u201cFinish removal\u201d to delete its profile.",
      ),
    ).toBeVisible();
  });

  it("should remove the access without account access only once the user confirms it never had any", async () => {
    const removeAgentAccess = mockRemoveAgentAccess()
      .mockRejectedValueOnce(new AgentApp16AccessError("Ledger Sync is off"))
      .mockResolvedValue({ ...ACCESS_REMOVED, accountAccessRemoved: false });
    const { user } = await startRemoval(removeAgentAccess);
    await user.press(screen.getByText("Remove access"));

    expect(await screen.findByText(/Couldn\u2019t check account access/)).toBeVisible();
    expect(screen.getByTestId("agent-intent-removal-remove-access")).toBeDisabled();

    fireEvent(screen.getByTestId("agent-intent-removal-no-account-access"), "checkedChange", true);
    await user.press(screen.getByText("Remove access"));

    expect(await screen.findByText("Remove Oscar\u2019s agent? (step 2/2)")).toBeVisible();
    expect(removeAgentAccess).toHaveBeenCalledTimes(2);
    expect(removeAgentAccess).toHaveBeenLastCalledWith({
      agentPublicKey: profile.agentPubkey,
      withoutAccountAccess: true,
    });
  });

  it("should show a refusal on the device as info and remove the access on a new try", async () => {
    const removeAgentAccess = mockRemoveAgentAccess()
      .mockRejectedValueOnce(refusedOnDevice())
      .mockResolvedValue(ACCESS_REMOVED);
    const { user } = await startRemoval(removeAgentAccess);
    await user.press(screen.getByText("Remove access"));

    expect(await screen.findByText("Rejected on Ledger device")).toBeVisible();
    expect(
      screen.getByText("You have rejected agent removal on your Ledger device."),
    ).toBeVisible();
    expect(screen.UNSAFE_getByType(Spot).props.appearance).toBe("muted");
    await user.press(screen.getByText("Try again"));

    expect(await screen.findByText("Remove Oscar\u2019s agent? (step 2/2)")).toBeVisible();
    expect(removeAgentAccess).toHaveBeenCalledTimes(2);
  });

  it("should go back to the agent when the user closes a refusal on the device", async () => {
    const removeAgentAccess = mockRemoveAgentAccess().mockRejectedValue(refusedOnDevice());
    const { user, onRemoved } = await startRemoval(removeAgentAccess);
    await user.press(screen.getByText("Remove access"));

    await user.press(await screen.findByText("Close"));

    expect(screen.queryByTestId("removal-sheet-open")).toBeNull();
    expect(screen.getByText("Remove agent")).toBeVisible();
    expect(removeAgentAccess).toHaveBeenCalledTimes(1);
    expect(onRemoved).not.toHaveBeenCalled();
  });

  it("should offer to retry when removing the access fails", async () => {
    const removeAgentAccess = mockRemoveAgentAccess()
      .mockRejectedValueOnce(new Error("Device disconnected"))
      .mockResolvedValue(ACCESS_REMOVED);
    const { user } = await startRemoval(removeAgentAccess);
    await user.press(screen.getByText("Remove access"));

    expect(
      await screen.findByText(
        "Removing access failed. The profile was kept; retry to remove access and delete it.",
      ),
    ).toBeVisible();
    expect(screen.UNSAFE_getByType(Spot).props.appearance).toBe("error");
    await user.press(screen.getByText("Retry"));

    expect(await screen.findByText("Remove Oscar\u2019s agent? (step 2/2)")).toBeVisible();
    expect(removeAgentAccess).toHaveBeenCalledTimes(2);
  });

  it("should retry only the profile deletion when it fails", async () => {
    deleteProfile.mockImplementationOnce(() => agentIntentErrorResponse(500, "Boom"));
    const removeAgentAccess = mockRemoveAgentAccess().mockResolvedValue(ACCESS_REMOVED);
    const { user, onRemoved } = await startRemoval(removeAgentAccess);
    await user.press(screen.getByText("Remove access"));
    await user.press(await screen.findByText("Finish removal"));

    expect(
      await screen.findByText(
        "Deleting the profile failed. Agent access is removed; retry deletes only the profile.",
      ),
    ).toBeVisible();
    expect(onRemoved).not.toHaveBeenCalled();
    await user.press(screen.getByText("Retry"));

    await waitFor(() => expect(onRemoved).toHaveBeenCalledTimes(1));
    expect(deleteProfile).toHaveBeenCalledTimes(2);
    expect(removeAgentAccess).toHaveBeenCalledTimes(1);
  });

  it("should resume at the second step when the user comes back to a removal", async () => {
    const removeAgentAccess = mockRemoveAgentAccess().mockResolvedValue(ACCESS_REMOVED);
    const { user } = await startRemoval(removeAgentAccess);
    await user.press(screen.getByText("Remove access"));
    await user.press(await screen.findByText("Cancel"));
    expect(screen.queryByTestId("removal-sheet-open")).toBeNull();

    await user.press(screen.getByText("Remove agent"));

    expect(screen.getByText("Remove Oscar\u2019s agent? (step 2/2)")).toBeVisible();
    expect(removeAgentAccess).toHaveBeenCalledTimes(1);
  });

  it("should start again from the first step after the user cancels it", async () => {
    const { user } = await startRemoval(mockRemoveAgentAccess().mockResolvedValue(ACCESS_REMOVED));

    await user.press(screen.getByText("Cancel"));
    expect(screen.queryByTestId("removal-sheet-open")).toBeNull();
    await user.press(screen.getByText("Remove agent"));

    expect(screen.getByText("Remove Oscar\u2019s agent? (step 1/2)")).toBeVisible();
  });
});
