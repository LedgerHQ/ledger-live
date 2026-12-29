import React from "react";
import { act, fireEvent, screen, userEvent, waitFor, within } from "@testing-library/react-native";
import { BackHandler, Keyboard, StyleSheet } from "react-native";
import { Refresh } from "@ledgerhq/lumen-ui-rnative/symbols";
import { http, HttpResponse } from "msw";
import { useGetAgentProfilesQuery } from "@domain/api-agent-intent";
import {
  AGENT_PROFILES_URL,
  agentIntentErrorResponse,
  listenToAgentIntentApi,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import { mockAgentProfileRecord } from "@domain/entity-agent-intent/schema.mock";
import {
  formatAgentIconRef,
  parseAgentIconRef,
  pickAgentAvatar,
  pickAnotherAgentAvatar,
} from "@features/platform-agent-intent";
import {
  AgentHalftoneScrollView,
  type AgentPageScroll,
} from "@features/platform-agent-intent/native";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { AgentEnrollment } from "./AgentEnrollment";
import type { AgentEnrollmentPort, AgentEnrollmentSteps, AgentLinkRequest } from "./types";
import { previewAgentLink } from "./agentLinkPreview";

const NEW_AGENT_KEY = `03${"ab".repeat(32)}`;
const OTHER_AGENT_KEY = `03${"cd".repeat(32)}`;
const EDITED_NAME_DISCLAIMER = "Once your agent is added, you won't be able to change the name.";
const AGENT_NAME_DISCLAIMER = `This name was provided by the AI agent. ${EDITED_NAME_DISCLAIMER}`;

const existingProfile = mockAgentProfileRecord({
  profile: {
    name: "Oscar’s agent",
    description: "d",
    source: "openclaw",
    iconRef: "agent-mark:v1:1:1",
  },
});

/** The images other agents use, which a new image avoids. */
const existingAvatars = () =>
  [parseAgentIconRef(existingProfile.profile.iconRef)].flatMap(avatar => avatar ?? []);

function enrollmentLink(overrides: Record<string, string> = {}) {
  return {
    v: "2",
    publicKey: NEW_AGENT_KEY,
    name: "Portfolio Bot",
    description: "Proposes portfolio operations.",
    source: "hermes",
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    signature: "3045",
    ...overrides,
  };
}

function fakeSteps(overrides: Partial<AgentEnrollmentSteps> = {}) {
  return {
    connect: jest.fn().mockResolvedValue(undefined),
    runDeviceSteps: jest.fn(async ({ name }: { name: string }) => ({ name })),
    fixedName: jest.fn((): string | undefined => undefined),
    saveProfile: jest.fn().mockResolvedValue(undefined),
    deliver: jest.fn().mockResolvedValue(undefined),
    reject: jest.fn().mockResolvedValue(undefined),
    close: jest.fn(),
    ...overrides,
  };
}

function refusedOnDevice() {
  const error = new Error("Refused");
  error.name = "UserRefusedOnDevice";
  return error;
}

function rejectionRefused() {
  const error = new Error("The device may have added this agent already");
  error.name = "AgentEnrollmentCommittedError";
  return error;
}

const server = listenToAgentIntentApi();

function expireTheLink() {
  const later = Date.now() + 60 * 60_000;
  return jest.spyOn(Date, "now").mockReturnValue(later);
}

function failingToStart(): AgentEnrollmentPort["startEnrollment"] {
  return () => {
    throw new Error("The enrollment channel has expired.");
  };
}

function renderEnrollment({
  search = enrollmentLink(),
  steps,
  isFocused,
}: {
  search?: Record<string, string>;
  steps?: AgentEnrollmentSteps;
  isFocused?: boolean;
} = {}) {
  const port: AgentEnrollmentPort = {
    validateLink: previewAgentLink,
    ...(steps && { startEnrollment: () => steps }),
  };
  const props = {
    search,
    port,
    onDone: jest.fn(),
    onClose: jest.fn(),
    onOpenAgent: jest.fn(),
    scrollY: { get: () => 0, set: jest.fn() } as unknown as AgentPageScroll,
    isFocused,
  };
  renderWithProviders(<AgentEnrollment {...props} />);
  return props;
}

describe("AgentEnrollment (Native)", () => {
  beforeEach(() => {
    server.use(http.get(AGENT_PROFILES_URL, () => HttpResponse.json([existingProfile])));
  });

  it("should bring in the title, the name, the edit button and the steps one after another", async () => {
    renderEnrollment();
    await screen.findByText("Portfolio Bot");

    const lines = screen.getAllByTestId("agent-intent-rising-line");
    const delays = lines.map(line => StyleSheet.flatten(line.props.style).animationDelay);
    expect(delays.map(delay => delay - delays[0])).toEqual([0, 70, 140, 210]);
    expect(within(lines[0]).getByText("New agent")).toBeVisible();
    expect(within(lines[1]).getByText("Portfolio Bot")).toBeVisible();
    expect(within(lines[2]).getByTestId("agent-intent-enrollment-edit-name")).toBeVisible();
    expect(within(lines[3]).getByTestId("agent-intent-enrollment-steps")).toBeVisible();
    expect(within(lines[3]).getByTestId("agent-intent-enrollment-agent-id")).toBeVisible();
  });

  it("should show the agent, its ID and what it gets before any approval", async () => {
    renderEnrollment();

    expect(await screen.findByText("Portfolio Bot")).toBeVisible();
    expect(screen.getByText("New agent")).toBeVisible();
    expect(screen.getByTestId("agent-intent-avatar-replay").props.accessibilityLabel).toBe(
      "Replay Portfolio Bot avatar animation",
    );
    expect(screen.getByText("Proposes portfolio operations. (Generated by agent)")).toBeVisible();
    expect(screen.getByTestId("agent-intent-enrollment-agent-id")).toBeVisible();
    expect(screen.getByText("Intent path")).toBeVisible();
    expect(screen.getByText("Approve or reject adding agent")).toBeVisible();
    expect(screen.getByText("Access your private keys")).toBeVisible();
    expect(screen.getByText("View synced accounts")).toBeVisible();
    expect(screen.getByText("Hermes")).toBeVisible();
    expect(screen.getByTestId("agent-intent-avatar")).toBeVisible();
    expect(screen.getByTestId("agent-intent-halftone")).toBeOnTheScreen();
  });

  it("should tell the app's top bar how far the review is scrolled", async () => {
    const { scrollY } = renderEnrollment();

    fireEvent.scroll(await screen.findByTestId("agent-intent-enrollment-review-content"), {
      nativeEvent: { contentOffset: { x: 0, y: 80 } },
    });

    expect(scrollY.set).toHaveBeenLastCalledWith(80);
  });

  it("should tell the page when another screen covers it", async () => {
    renderEnrollment({ isFocused: false });
    await screen.findByTestId("agent-intent-enrollment-review-content");

    expect(screen.UNSAFE_getByType(AgentHalftoneScrollView).props.isFocused).toBe(false);
  });

  it("should explain the agent ID in a sheet that closes", async () => {
    const user = userEvent.setup();
    renderEnrollment();
    const sheet = "agent-intent-enrollment-agent-id-sheet";

    await user.press(await screen.findByTestId("agent-intent-enrollment-agent-id-info"));

    expect(screen.getByTestId(sheet)).toBeExpanded();
    expect(screen.getByText(/appears on every proposal to verify its authenticity/)).toBeVisible();
    await user.press(screen.getByTestId(`${sheet}-dismiss`));

    expect(screen.getByTestId(sheet)).toBeCollapsed();
  });

  it("should save the renamed agent on the device and its own description with its profile", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps();
    const { onOpenAgent } = renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
    await user.clear(screen.getByTestId("agent-intent-enrollment-profile-input"));
    await user.type(screen.getByTestId("agent-intent-enrollment-profile-input"), "  Savings bot ");
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-save"));
    await user.press(screen.getByTestId("agent-intent-enrollment-edit-description"));
    await user.clear(screen.getByTestId("agent-intent-enrollment-profile-input"));
    await user.type(screen.getByTestId("agent-intent-enrollment-profile-input"), "Saves monthly.");
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-save"));

    expect(screen.getByText("Savings bot")).toBeVisible();
    expect(screen.getByText("Saves monthly.")).toBeVisible();
    expect(screen.getByTestId("agent-intent-enrollment-profile-sheet")).toBeCollapsed();
    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));
    await user.press(await screen.findByText("Continue"));

    expect(steps.runDeviceSteps).toHaveBeenCalledWith({ name: "Savings bot" });
    expect(steps.saveProfile).toHaveBeenCalledWith({
      iconRef: expect.stringMatching(/^agent-mark:v1:\d+:\d+$/),
      description: "Saves monthly.",
    });
    expect(onOpenAgent).toHaveBeenCalledWith(NEW_AGENT_KEY, "Savings bot");
  });

  it("should show the name the device steps used when an earlier write fixed it", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({
      runDeviceSteps: jest.fn().mockResolvedValue({ name: "Earlier name" }),
    });
    const { onOpenAgent } = renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
    await user.clear(screen.getByTestId("agent-intent-enrollment-profile-input"));
    await user.type(screen.getByTestId("agent-intent-enrollment-profile-input"), "Savings bot");
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-save"));
    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));
    await user.press(await screen.findByText("Continue"));

    expect(onOpenAgent).toHaveBeenCalledWith(NEW_AGENT_KEY, "Earlier name");
  });

  it("should keep the name fixed once the device holds the agent", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({
      saveProfile: jest.fn().mockRejectedValue(new Error("BFF down")),
    });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));

    expect(await screen.findByTestId("agent-intent-enrollment-profile-failed")).toBeVisible();
    expect(screen.getByTestId("agent-intent-enrollment-edit-name")).toBeDisabled();
  });

  it("should ask for another name when the Ledger can't save it, then send the new one", async () => {
    const user = userEvent.setup();
    const refusedName = Object.assign(new Error("can't keep this agent name"), {
      name: "AgentNameUnsupportedError",
    });
    const runDeviceSteps = jest
      .fn()
      .mockRejectedValueOnce(refusedName)
      .mockImplementation(async ({ name }: { name: string }) => ({ name }));
    renderEnrollment({ steps: fakeSteps({ runDeviceSteps }) });
    const problem = "Your Ledger can't save this agent name. Edit the name, then try again.";

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));

    expect(await screen.findByText(problem)).toBeVisible();
    await user.press(screen.getByTestId("agent-intent-enrollment-edit-name"));
    await user.clear(screen.getByTestId("agent-intent-enrollment-profile-input"));
    await user.type(screen.getByTestId("agent-intent-enrollment-profile-input"), "Savings bot");
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-save"));
    expect(screen.queryByText(problem)).toBeNull();
    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));

    await waitFor(() => expect(runDeviceSteps).toHaveBeenLastCalledWith({ name: "Savings bot" }));
  });

  it("should keep the name fixed after a device step failure that may have saved it", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({
      runDeviceSteps: jest.fn().mockRejectedValue(new Error("response lost")),
      fixedName: () => "Portfolio Bot",
    });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));

    expect(await screen.findByTestId("agent-intent-enrollment-failed")).toBeVisible();
    expect(screen.getByTestId("agent-intent-enrollment-edit-name")).toBeDisabled();
  });

  it("should let the name change after a device step failure that wrote nothing", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({
      runDeviceSteps: jest.fn().mockRejectedValue(new Error("response lost")),
    });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));

    expect(await screen.findByTestId("agent-intent-enrollment-failed")).toBeVisible();
    expect(screen.getByTestId("agent-intent-enrollment-edit-name")).toBeEnabled();
  });

  it("should keep the name the device saved when account access is refused after it", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({
      runDeviceSteps: jest.fn().mockRejectedValue(refusedOnDevice()),
      fixedName: () => "Earlier name",
    });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
    await user.clear(screen.getByTestId("agent-intent-enrollment-profile-input"));
    await user.type(screen.getByTestId("agent-intent-enrollment-profile-input"), "Savings bot");
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-save"));
    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));
    await user.press(await screen.findByTestId("agent-intent-enrollment-declined-dismiss"));

    expect(screen.getByTestId("agent-intent-enrollment-edit-name")).toBeDisabled();
    expect(screen.getByText("Earlier name")).toBeVisible();
    expect(screen.queryByText("Savings bot")).toBeNull();
  });

  it("should let the name change after a refusal on the device, which saved nothing", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({ runDeviceSteps: jest.fn().mockRejectedValue(refusedOnDevice()) });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));
    await user.press(await screen.findByTestId("agent-intent-enrollment-declined-dismiss"));

    expect(screen.getByTestId("agent-intent-enrollment-edit-name")).toBeEnabled();
  });

  it("should ask for another description when the profile can't take it", async () => {
    const user = userEvent.setup();
    const refusedDescription = Object.assign(new Error("can't save this description"), {
      name: "AgentDescriptionUnsupportedError",
    });
    const steps = fakeSteps({ saveProfile: jest.fn().mockRejectedValue(refusedDescription) });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));

    expect(
      await screen.findByText("This description can't be saved. Edit it, then try again."),
    ).toBeVisible();
    expect(screen.getByTestId("agent-intent-enrollment-edit-description")).toBeEnabled();
  });

  it("should label the name field Name, with a refresh icon to draw another image", async () => {
    const user = userEvent.setup();
    renderEnrollment();

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));

    expect(screen.UNSAFE_getByProps({ title: "Edit image or name" })).toBeTruthy();
    expect(screen.getByTestId("agent-intent-enrollment-profile-input").props.label).toBe("Name");
    expect(screen.getByTestId("agent-intent-enrollment-generate-image").props.icon).toBe(Refresh);
  });

  it("should say under the name, not the description, that the name is fixed once added", async () => {
    const user = userEvent.setup();
    renderEnrollment();

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));

    expect(screen.getByText(AGENT_NAME_DISCLAIMER)).toBeVisible();
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-sheet-dismiss"));
    await user.press(screen.getByTestId("agent-intent-enrollment-edit-description"));

    expect(screen.queryByText(AGENT_NAME_DISCLAIMER)).toBeNull();
    expect(screen.queryByText(EDITED_NAME_DISCLAIMER)).toBeNull();
  });

  it("should not credit the agent with a name the user changed", async () => {
    const user = userEvent.setup();
    renderEnrollment();

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
    await user.type(screen.getByTestId("agent-intent-enrollment-profile-input"), " v2");
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-save"));
    await user.press(screen.getByTestId("agent-intent-enrollment-edit-name"));

    expect(screen.getByText(EDITED_NAME_DISCLAIMER)).toBeVisible();
    expect(screen.queryByText(AGENT_NAME_DISCLAIMER)).toBeNull();
  });

  it("should pin Save to the sheet footer so the keyboard cannot cover it", async () => {
    const user = userEvent.setup();
    renderEnrollment();

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));

    expect(screen.getByRole("button", { name: "Save" })).toBeVisible();
    expect(
      within(screen.getByTestId("agent-intent-enrollment-profile-form")).queryByRole("button", {
        name: "Save",
      }),
    ).toBeNull();
    expect(screen.queryByText("Cancel")).toBeNull();
  });

  it.each([
    ["is blank", "   "],
    ["is over 80 characters", "n".repeat(81)],
  ])("should not save a name that %s", async (_case, name) => {
    const user = userEvent.setup();
    renderEnrollment();

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
    await user.clear(screen.getByTestId("agent-intent-enrollment-profile-input"));
    await user.type(screen.getByTestId("agent-intent-enrollment-profile-input"), name);

    expect(screen.getByTestId("agent-intent-enrollment-profile-save")).toBeDisabled();
  });

  it("should not save a description over 280 characters", async () => {
    const user = userEvent.setup();
    renderEnrollment();

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-description"));
    await user.clear(screen.getByTestId("agent-intent-enrollment-profile-input"));
    await user.paste(screen.getByTestId("agent-intent-enrollment-profile-input"), "d".repeat(281));

    expect(screen.getByTestId("agent-intent-enrollment-profile-save")).toBeDisabled();
  });

  it("should keep the agent's name when the edit sheet is closed without saving", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps();
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
    await user.type(screen.getByTestId("agent-intent-enrollment-profile-input"), " v2");
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-sheet-dismiss"));
    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));
    await screen.findByText("Continue");

    expect(screen.queryByText("Portfolio Bot v2")).toBeNull();
    expect(steps.saveProfile).toHaveBeenCalledWith({
      iconRef: expect.stringMatching(/^agent-mark:v1:\d+:\d+$/),
    });
  });

  describe("on Android's back button", () => {
    const newestFirstHandlers: (() => boolean | null | undefined)[] = [];
    let addListener: jest.SpiedFunction<typeof BackHandler.addEventListener>;

    beforeEach(() => {
      addListener = jest
        .spyOn(BackHandler, "addEventListener")
        .mockImplementation((_event, handler) => {
          const press = () => handler(undefined as never);
          newestFirstHandlers.unshift(press);
          const remove = () => newestFirstHandlers.splice(newestFirstHandlers.indexOf(press), 1);
          return { remove } as unknown as ReturnType<typeof BackHandler.addEventListener>;
        });
    });

    afterEach(() => {
      addListener.mockRestore();
      newestFirstHandlers.length = 0;
    });

    function pressBack() {
      let isHandled = false;
      act(() => {
        isHandled = [...newestFirstHandlers].some(handler => handler() === true);
      });
      return isHandled;
    }

    it("should close only the edit sheet", async () => {
      const user = userEvent.setup();
      renderEnrollment({ steps: fakeSteps() });
      await screen.findByTestId("agent-intent-enrollment-edit-name");
      expect(pressBack()).toBe(false);
      await user.press(screen.getByTestId("agent-intent-enrollment-edit-name"));
      await user.type(screen.getByTestId("agent-intent-enrollment-profile-input"), " v2");

      expect(pressBack()).toBe(true);

      expect(screen.queryByTestId("agent-intent-enrollment-profile-input")).toBeNull();
      expect(screen.getByText("Portfolio Bot")).toBeVisible();
      expect(pressBack()).toBe(false);
    });

    it("should close only the agent ID sheet", async () => {
      const user = userEvent.setup();
      renderEnrollment();
      await user.press(await screen.findByTestId("agent-intent-enrollment-agent-id-info"));

      expect(pressBack()).toBe(true);

      expect(screen.getByTestId("agent-intent-enrollment-agent-id-sheet")).toBeCollapsed();
      expect(pressBack()).toBe(false);
    });

    it("should close only the declined sheet", async () => {
      const user = userEvent.setup();
      const steps = fakeSteps({ runDeviceSteps: jest.fn().mockRejectedValue(refusedOnDevice()) });
      const { onDone } = renderEnrollment({ steps });
      await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));
      await screen.findByText("Rejected on Ledger device");

      expect(pressBack()).toBe(true);

      expect(screen.getByTestId("agent-intent-enrollment-declined")).toBeCollapsed();
      expect(screen.getByTestId("agent-intent-enrollment-review")).toBeVisible();
      expect(steps.runDeviceSteps).toHaveBeenCalledTimes(1);
      expect(onDone).not.toHaveBeenCalled();
      expect(pressBack()).toBe(false);
    });
  });

  it("should keep the approval disabled until enrollment is available", async () => {
    renderEnrollment();

    expect(await screen.findByTestId("agent-intent-enrollment-approve")).toBeDisabled();
    expect(screen.queryByText(/coming soon|enrollment\.unavailable/)).toBeNull();
  });

  it("should leave without telling the agent when enrollment is not available", async () => {
    const user = userEvent.setup();
    const { onDone } = renderEnrollment();

    await user.press(await screen.findByTestId("agent-intent-enrollment-reject"));

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("should explain why a link is not valid and close", async () => {
    const user = userEvent.setup();
    const { onClose } = renderEnrollment({ search: enrollmentLink({ signature: "" }) });

    expect(
      within(screen.getByTestId("agent-intent-enrollment-invalid")).getByText(
        "Agent link not valid",
      ),
    ).toBeVisible();
    expect(
      screen.getByText("This enrollment link is incomplete. Ask your agent for a new link."),
    ).toBeVisible();
    await user.press(screen.getByTestId("agent-intent-enrollment-close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should check the link again when the user tries again", async () => {
    const user = userEvent.setup();
    const validateLink = jest.fn(previewAgentLink);
    renderWithProviders(
      <AgentEnrollment
        search={enrollmentLink({ signature: "" })}
        port={{ validateLink }}
        onDone={jest.fn()}
        onClose={jest.fn()}
        onOpenAgent={jest.fn()}
      />,
    );
    const checksBefore = validateLink.mock.calls.length;

    await user.press(screen.getByTestId("agent-intent-enrollment-check-link-again"));

    expect(validateLink.mock.calls.length).toBeGreaterThan(checksBefore);
    expect(screen.getByTestId("agent-intent-enrollment-invalid")).toBeVisible();
  });

  it("should explain in the recovery wording why a recovery link is not valid", () => {
    renderEnrollment({
      search: enrollmentLink({ v: "3", recovery: "true", expiresAt: "2020-01-01T00:00:00Z" }),
    });

    expect(
      screen.getByText("This recovery link has expired. Ask your agent for a new link."),
    ).toBeVisible();
  });

  it("should not offer to add an agent that is already added", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps();
    const { onOpenAgent } = renderEnrollment({
      search: enrollmentLink({ publicKey: existingProfile.agentPubkey.toUpperCase() }),
      steps,
    });

    expect(
      within(await screen.findByTestId("agent-intent-enrollment-already-added")).getByText(
        "Agent already added",
      ),
    ).toBeVisible();
    expect(screen.getByText("Portfolio Bot is already one of your agents.")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-enrollment-approve")).toBeNull();
    await user.press(screen.getByText("Go to Portfolio Bot"));

    expect(onOpenAgent).toHaveBeenCalledWith(
      existingProfile.agentPubkey.toUpperCase(),
      "Portfolio Bot",
    );
    expect(steps.connect).not.toHaveBeenCalled();
  });

  it("should not offer to add an agent whose profile cannot be read", async () => {
    server.use(
      http.get(AGENT_PROFILES_URL, () =>
        HttpResponse.json([existingProfile, { agentPubkey: NEW_AGENT_KEY }]),
      ),
    );
    renderEnrollment({ steps: fakeSteps() });

    expect(await screen.findByText("Agent already added")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-enrollment-approve")).toBeNull();
  });

  it("should save the image generated in the name sheet with the profile", async () => {
    const firstCandidate = jest.spyOn(Math, "random").mockReturnValue(0);
    try {
      const user = userEvent.setup();
      const steps = fakeSteps();
      renderEnrollment({ steps });
      const taken = existingAvatars();
      const suggested = pickAgentAvatar(taken, () => 0);
      const generated = pickAnotherAgentAvatar(taken, [suggested], suggested, () => 0);

      await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
      await user.press(screen.getByRole("button", { name: "Generate another image" }));
      await user.press(screen.getByTestId("agent-intent-enrollment-profile-save"));
      await user.press(screen.getByTestId("agent-intent-enrollment-approve"));

      await waitFor(() =>
        expect(steps.saveProfile).toHaveBeenCalledWith({
          iconRef: formatAgentIconRef(generated),
        }),
      );
      expect(formatAgentIconRef(generated)).not.toBe(formatAgentIconRef(suggested));
    } finally {
      firstCandidate.mockRestore();
    }
  });

  it("should hide the image while the name is typed, so the field stays above Save", async () => {
    const user = userEvent.setup();
    renderEnrollment({ steps: fakeSteps() });

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
    const input = screen.getByTestId("agent-intent-enrollment-profile-input");
    expect(screen.getByRole("button", { name: "Generate another image" })).toBeVisible();

    fireEvent(input, "focus");
    expect(screen.queryByRole("button", { name: "Generate another image" })).toBeNull();

    fireEvent(input, "blur");
    expect(screen.getByRole("button", { name: "Generate another image" })).toBeVisible();
  });

  it("should show the image again when the keyboard closes without the field losing focus", async () => {
    const keyboardHidden: Array<() => void> = [];
    const addListener = jest
      .spyOn(Keyboard, "addListener")
      .mockImplementation((event, listener) => {
        if (event === "keyboardDidHide") keyboardHidden.push(() => listener(undefined as never));
        return { remove: jest.fn() } as unknown as ReturnType<typeof Keyboard.addListener>;
      });
    try {
      const user = userEvent.setup();
      renderEnrollment({ steps: fakeSteps() });
      await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
      fireEvent(screen.getByTestId("agent-intent-enrollment-profile-input"), "focus");
      expect(screen.queryByRole("button", { name: "Generate another image" })).toBeNull();

      act(() => keyboardHidden.forEach(hide => hide()));

      expect(screen.getByRole("button", { name: "Generate another image" })).toBeVisible();
    } finally {
      addListener.mockRestore();
    }
  });

  it("should keep the suggested image when the name sheet is closed without saving", async () => {
    const firstCandidate = jest.spyOn(Math, "random").mockReturnValue(0);
    try {
      const user = userEvent.setup();
      const steps = fakeSteps();
      renderEnrollment({ steps });
      const suggested = pickAgentAvatar(existingAvatars(), () => 0);

      await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
      await user.press(screen.getByRole("button", { name: "Generate another image" }));
      await user.press(screen.getByTestId("agent-intent-enrollment-profile-sheet-dismiss"));
      await user.press(screen.getByTestId("agent-intent-enrollment-approve"));

      await waitFor(() =>
        expect(steps.saveProfile).toHaveBeenCalledWith({
          iconRef: formatAgentIconRef(suggested),
        }),
      );
    } finally {
      firstCandidate.mockRestore();
    }
  });

  it("should keep crediting the agent with its name after only the image was saved", async () => {
    const user = userEvent.setup();
    renderEnrollment({ steps: fakeSteps() });

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
    await user.press(screen.getByRole("button", { name: "Generate another image" }));
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-save"));
    await user.press(screen.getByTestId("agent-intent-enrollment-edit-name"));

    expect(screen.getByText(AGENT_NAME_DISCLAIMER)).toBeVisible();
  });

  it("should keep a recovered agent's saved image and edit only its name", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps();
    renderEnrollment({
      search: enrollmentLink({ v: "3", publicKey: existingProfile.agentPubkey }),
      steps,
    });

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
    expect(screen.queryByRole("button", { name: "Generate another image" })).toBeNull();
    expect(screen.UNSAFE_getByProps({ title: "Agent name" })).toBeTruthy();
    expect(screen.getByTestId("agent-intent-enrollment-profile-input").props.label).toBe("Name");
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-sheet-dismiss"));
    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));

    await waitFor(() => expect(steps.saveProfile).toHaveBeenCalledWith({}));
  });

  it("should give a recovered agent without a saved image one to save", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps();
    server.use(
      http.get(AGENT_PROFILES_URL, () =>
        HttpResponse.json([
          { ...existingProfile, profile: { ...existingProfile.profile, iconRef: undefined } },
        ]),
      ),
    );
    renderEnrollment({
      search: enrollmentLink({ v: "3", publicKey: existingProfile.agentPubkey }),
      steps,
    });

    await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
    expect(screen.getByRole("button", { name: "Generate another image" })).toBeVisible();
    await user.press(screen.getByTestId("agent-intent-enrollment-profile-sheet-dismiss"));
    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));

    await waitFor(() =>
      expect(steps.saveProfile).toHaveBeenCalledWith({
        iconRef: expect.stringMatching(/^agent-mark:v1:\d+:\d+$/),
      }),
    );
  });

  it("should not show again in the next sheet the images already shown", async () => {
    const firstCandidate = jest.spyOn(Math, "random").mockReturnValue(0);
    try {
      const user = userEvent.setup();
      const steps = fakeSteps();
      renderEnrollment({ steps });
      const taken = existingAvatars();
      const suggested = pickAgentAvatar(taken, () => 0);
      const second = pickAnotherAgentAvatar(taken, [suggested], suggested, () => 0);
      const third = pickAnotherAgentAvatar(taken, [suggested, second], second, () => 0);

      await user.press(await screen.findByTestId("agent-intent-enrollment-edit-name"));
      await user.press(screen.getByRole("button", { name: "Generate another image" }));
      await user.press(screen.getByTestId("agent-intent-enrollment-profile-sheet-dismiss"));
      await user.press(screen.getByTestId("agent-intent-enrollment-edit-name"));
      await user.press(screen.getByRole("button", { name: "Generate another image" }));
      await user.press(screen.getByTestId("agent-intent-enrollment-profile-save"));
      await user.press(screen.getByTestId("agent-intent-enrollment-approve"));

      await waitFor(() =>
        expect(steps.saveProfile).toHaveBeenCalledWith({ iconRef: formatAgentIconRef(third) }),
      );
    } finally {
      firstCandidate.mockRestore();
    }
  });

  it("should review the recovery of an agent that is already added", async () => {
    renderEnrollment({
      search: enrollmentLink({ v: "3", publicKey: existingProfile.agentPubkey }),
    });

    expect(await screen.findByText("Recover agent")).toBeVisible();
    expect(
      within(
        screen.getByTestId("agent-intent-collapsed-title", { includeHiddenElements: true }),
      ).getByText("Recover agent", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.getByText("Review and approve agent")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-enrollment-can-do")).toBeNull();
  });

  it("should register the agent on the device, save its profile and deliver the result", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps();
    const { onOpenAgent } = renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));

    expect(
      await screen.findByText("The encrypted result was delivered and acknowledged by your agent."),
    ).toBeVisible();
    expect(steps.connect).toHaveBeenCalledTimes(1);
    expect(steps.runDeviceSteps).toHaveBeenCalledTimes(1);
    expect(steps.runDeviceSteps).toHaveBeenCalledWith({ name: "Portfolio Bot" });
    expect(steps.saveProfile).toHaveBeenCalledWith({
      iconRef: expect.stringMatching(/^agent-mark:v1:\d+:\d+$/),
    });
    expect(steps.saveProfile).not.toHaveBeenCalledWith({ iconRef: "agent-mark:v1:1:1" });
    expect(steps.deliver).toHaveBeenCalledTimes(1);

    await user.press(screen.getByText("Continue"));
    expect(onOpenAgent).toHaveBeenCalledWith(NEW_AGENT_KEY, "Portfolio Bot");
  });

  it("should not ask the device anything when the agent is not reachable", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({ connect: jest.fn().mockRejectedValue(new Error("closed")) });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));

    expect(await screen.findByText("Your agent isn't reachable")).toBeVisible();
    expect(steps.runDeviceSteps).not.toHaveBeenCalled();
    expect(screen.getByTestId("agent-intent-enrollment-approve")).toBeEnabled();
  });

  it("should tell the request expired when the agent can no longer be reached after its expiry", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({ connect: jest.fn().mockRejectedValue(new Error("expired")) });
    renderEnrollment({ steps });
    const approveButton = await screen.findByTestId("agent-intent-enrollment-approve");
    const now = expireTheLink();

    await user.press(approveButton);

    expect(
      await screen.findByText("This request has expired. Start again from your agent."),
    ).toBeVisible();
    expect(screen.queryByText("Your agent isn't reachable")).toBeNull();
    now.mockRestore();
  });

  it("should tell the request expired when the enrollment can no longer be opened", async () => {
    const user = userEvent.setup();
    const props = {
      search: enrollmentLink(),
      port: { validateLink: previewAgentLink, startEnrollment: failingToStart() },
      onDone: jest.fn(),
      onClose: jest.fn(),
      onOpenAgent: jest.fn(),
    };
    renderWithProviders(<AgentEnrollment {...props} />);
    const approveButton = await screen.findByTestId("agent-intent-enrollment-approve");
    const now = expireTheLink();

    await user.press(approveButton);

    expect(
      await screen.findByText("This request has expired. Start again from your agent."),
    ).toBeVisible();
    now.mockRestore();
  });

  it("should leave on reject when the enrollment can no longer be opened", async () => {
    const user = userEvent.setup();
    const onDone = jest.fn();
    renderWithProviders(
      <AgentEnrollment
        search={enrollmentLink()}
        port={{ validateLink: previewAgentLink, startEnrollment: failingToStart() }}
        onDone={onDone}
        onClose={jest.fn()}
        onOpenAgent={jest.fn()}
      />,
    );

    await user.press(await screen.findByTestId("agent-intent-enrollment-reject"));

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("should offer to try again or reject once the device declines", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({ runDeviceSteps: jest.fn().mockRejectedValue(refusedOnDevice()) });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));

    expect(await screen.findByText("Rejected on Ledger device")).toBeVisible();
    expect(
      screen.getByText("You have rejected adding this agent on your Ledger device."),
    ).toBeVisible();
    expect(screen.getByTestId("agent-intent-enrollment-declined")).toBeExpanded();
    expect(screen.getByTestId("agent-intent-enrollment-review")).toBeVisible();
    expect(steps.saveProfile).not.toHaveBeenCalled();
    await user.press(screen.getByTestId("agent-intent-enrollment-declined-try-again"));
    expect(steps.runDeviceSteps).toHaveBeenCalledTimes(2);
  });

  it("should close the declined sheet and let the user reject from the review", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({ runDeviceSteps: jest.fn().mockRejectedValue(refusedOnDevice()) });
    const { onDone } = renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));
    await user.press(await screen.findByTestId("agent-intent-enrollment-declined-close"));

    expect(screen.getByTestId("agent-intent-enrollment-declined")).toBeCollapsed();
    expect(screen.queryByText("Rejected on Ledger device")).toBeNull();
    expect(steps.runDeviceSteps).toHaveBeenCalledTimes(1);
    await user.press(screen.getByTestId("agent-intent-enrollment-reject"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("should tell when the request expired before the device step", async () => {
    const user = userEvent.setup();
    const expired = new Error("expired");
    expired.name = "AgentRequestExpiredError";
    renderEnrollment({
      steps: fakeSteps({ runDeviceSteps: jest.fn().mockRejectedValue(expired) }),
    });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));

    expect(
      await screen.findByText("This request has expired. Start again from your agent."),
    ).toBeVisible();
  });

  it("should deliver the result even when the profile could not be saved", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({ saveProfile: jest.fn().mockRejectedValue(new Error("500")) });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));
    expect(await screen.findByText("Your agent is added and ready to use.")).toBeVisible();
    expect(steps.deliver).not.toHaveBeenCalled();
    await user.press(screen.getByTestId("agent-intent-enrollment-continue"));

    expect(steps.deliver).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Agent enrolled")).toBeVisible();
  });

  it("should retry the delivery the agent did not confirm", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({
      deliver: jest.fn().mockRejectedValueOnce(new Error("timeout")).mockResolvedValue(undefined),
    });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));
    expect(await screen.findByTestId("agent-intent-enrollment-delivery-failed")).toBeVisible();
    await user.press(screen.getByTestId("agent-intent-enrollment-retry-delivery"));

    expect(
      within(await screen.findByTestId("agent-intent-enrollment-delivered")).getByText(
        "The encrypted result was delivered and acknowledged by your agent.",
      ),
    ).toBeVisible();
    expect(steps.runDeviceSteps).toHaveBeenCalledTimes(1);
    expect(steps.deliver).toHaveBeenCalledTimes(2);
  });

  it("should tell the agent about a rejection before leaving", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps();
    const { onDone } = renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-reject"));

    expect(steps.reject).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(steps.runDeviceSteps).not.toHaveBeenCalled();
  });

  it("should leave even when the agent could not be told about the rejection", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({ reject: jest.fn().mockRejectedValue(new Error("committed")) });
    const { onDone } = renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-reject"));

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("should offer to retry when the agents cannot be loaded, then check the link against them", async () => {
    const user = userEvent.setup();
    server.use(http.get(AGENT_PROFILES_URL, () => agentIntentErrorResponse(500, "Boom")));
    renderEnrollment({ search: enrollmentLink({ publicKey: existingProfile.agentPubkey }) });

    expect(await screen.findByText("We could not load your agents.")).toBeVisible();
    expect(screen.queryByText("Portfolio Bot")).toBeNull();
    server.use(http.get(AGENT_PROFILES_URL, () => HttpResponse.json([existingProfile])));
    await user.press(screen.getByText("Try again"));

    expect(await screen.findByText("Agent already added")).toBeVisible();
  });

  it("should check the link against the agents loaded when it opens, not an older list", async () => {
    let profileRequests = 0;
    server.use(
      http.get(AGENT_PROFILES_URL, () => {
        profileRequests += 1;
        return HttpResponse.json([existingProfile]);
      }),
    );
    const props = {
      search: enrollmentLink({ publicKey: NEW_AGENT_KEY }),
      port: { validateLink: previewAgentLink },
      onDone: jest.fn(),
      onClose: jest.fn(),
      onOpenAgent: jest.fn(),
    };
    function AgentsThenLink({ showsLink }: Readonly<{ showsLink: boolean }>) {
      useGetAgentProfilesQuery();
      return showsLink ? <AgentEnrollment {...props} /> : null;
    }
    const { rerender } = renderWithProviders(<AgentsThenLink showsLink={false} />);
    await waitFor(() => expect(profileRequests).toBe(1));
    const addedElsewhere = mockAgentProfileRecord({
      agentPubkey: NEW_AGENT_KEY,
      profile: { name: "Portfolio Bot", description: "d", source: "hermes" },
    });
    server.use(
      http.get(AGENT_PROFILES_URL, () => HttpResponse.json([existingProfile, addedElsewhere])),
    );

    rerender(<AgentsThenLink showsLink />);

    expect(await screen.findByText("Agent already added")).toBeVisible();
  });

  it("should start over with the new agent when another link opens on the same screen", async () => {
    const user = userEvent.setup();
    const firstSteps = fakeSteps({ connect: jest.fn(() => new Promise<never>(() => undefined)) });
    const secondSteps = fakeSteps();
    const startEnrollment = jest
      .fn<AgentEnrollmentSteps, [AgentLinkRequest]>()
      .mockReturnValueOnce(firstSteps)
      .mockReturnValueOnce(secondSteps);
    const props = {
      port: { validateLink: previewAgentLink, startEnrollment },
      onDone: jest.fn(),
      onClose: jest.fn(),
      onOpenAgent: jest.fn(),
    };
    const { rerender } = renderWithProviders(
      <AgentEnrollment search={enrollmentLink()} {...props} />,
    );
    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));
    expect(await screen.findByText("Connecting to agent\u2026")).toBeVisible();

    rerender(
      <AgentEnrollment
        search={enrollmentLink({ publicKey: OTHER_AGENT_KEY, name: "Other Bot" })}
        {...props}
      />,
    );

    expect(await screen.findByText("Other Bot")).toBeVisible();
    expect(screen.queryByText("Portfolio Bot")).toBeNull();
    expect(firstSteps.close).toHaveBeenCalledTimes(1);
    await user.press(screen.getByText("Review"));
    expect(
      await screen.findByText("The encrypted result was delivered and acknowledged by your agent."),
    ).toBeVisible();
    expect(startEnrollment).toHaveBeenLastCalledWith(
      expect.objectContaining({ publicKey: OTHER_AGENT_KEY }),
    );
    expect(secondSteps.connect).toHaveBeenCalledTimes(1);
    expect(firstSteps.runDeviceSteps).not.toHaveBeenCalled();
  });

  it("should not offer to reject once the device added the agent", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({ saveProfile: jest.fn().mockRejectedValue(new Error("500")) });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));

    expect(await screen.findByText("Your agent is added and ready to use.")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-enrollment-reject")).toBeNull();
    expect(screen.getByTestId("agent-intent-enrollment-continue")).toBeVisible();
  });

  it("should retry only the profile once the device added the agent", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({
      saveProfile: jest.fn().mockRejectedValueOnce(new Error("500")).mockResolvedValue(undefined),
    });
    renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-approve"));
    await user.press(await screen.findByText("Retry"));

    expect(
      await screen.findByText("The encrypted result was delivered and acknowledged by your agent."),
    ).toBeVisible();
    expect(steps.connect).toHaveBeenCalledTimes(1);
    expect(steps.runDeviceSteps).toHaveBeenCalledTimes(1);
    expect(steps.saveProfile).toHaveBeenCalledTimes(2);
    expect(steps.deliver).toHaveBeenCalledTimes(1);
  });

  it("should stay and explain when the rejection is refused because the agent may already be added", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps({ reject: jest.fn().mockRejectedValue(rejectionRefused()) });
    const { onDone } = renderEnrollment({ steps });

    await user.press(await screen.findByTestId("agent-intent-enrollment-reject"));

    expect(await screen.findByText("This agent can no longer be rejected")).toBeVisible();
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.queryByTestId("agent-intent-enrollment-reject")).toBeNull();
    expect(screen.getByTestId("agent-intent-enrollment-approve")).toBeEnabled();
    expect(screen.getByTestId("agent-intent-enrollment-edit-name")).toBeDisabled();
  });
});
