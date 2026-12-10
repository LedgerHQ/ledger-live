import React from "react";
import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import { useGetAgentProfilesQuery } from "@domain/api-agent-intent";
import {
  AGENT_PROFILES_URL,
  agentIntentErrorResponse,
  listenToAgentIntentApi,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import { mockAgentProfileRecord } from "@domain/entity-agent-intent/schema.mock";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { AgentEnrollment } from "./AgentEnrollment";
import type {
  AgentEnrollmentPort,
  AgentEnrollmentSteps,
  AgentLinkRequest,
} from "./AgentEnrollment.types";
import { previewAgentLink } from "./agentLinkPreview";

const NEW_AGENT_KEY = `03${"ab".repeat(32)}`;
const OTHER_AGENT_KEY = `03${"cd".repeat(32)}`;

const existingProfile = mockAgentProfileRecord({
  profile: {
    name: "Oscar’s agent",
    description: "d",
    source: "openclaw",
    iconRef: "agent-mark:v1:1:1",
  },
});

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
    runDeviceSteps: jest.fn().mockResolvedValue({}),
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
}: { search?: Record<string, string>; steps?: AgentEnrollmentSteps } = {}) {
  const port: AgentEnrollmentPort = {
    validateLink: previewAgentLink,
    ...(steps && { startEnrollment: () => steps }),
  };
  const props = { search, port, onDone: jest.fn(), onOpenAgent: jest.fn() };
  renderWithProviders(<AgentEnrollment {...props} />);
  return props;
}

describe("AgentEnrollment (Native)", () => {
  beforeEach(() => {
    server.use(http.get(AGENT_PROFILES_URL, () => HttpResponse.json([existingProfile])));
  });

  it("should show the agent, its ID and what it gets before any approval", async () => {
    renderEnrollment();

    expect(await screen.findByText("Portfolio Bot")).toBeVisible();
    expect(screen.getByText("New agent")).toBeVisible();
    expect(screen.getByText("Proposes portfolio operations.")).toBeVisible();
    expect(screen.getByTestId("agent-intent-enrollment-agent-id")).toBeVisible();
    expect(screen.getByText("Accounts shared with the agent")).toBeVisible();
    expect(screen.getByText("Hermes")).toBeVisible();
    expect(screen.getByTestId("agent-intent-avatar")).toBeVisible();
  });

  it("should keep the approval disabled until enrollment is available", async () => {
    renderEnrollment();

    expect(await screen.findByTestId("agent-intent-enrollment-approve")).toBeDisabled();
    expect(screen.getByText("Approving agents in Ledger Wallet is coming soon.")).toBeVisible();
  });

  it("should leave without telling the agent when enrollment is not available", async () => {
    const user = userEvent.setup();
    const { onDone } = renderEnrollment();

    await user.press(await screen.findByTestId("agent-intent-enrollment-reject"));

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("should explain why a link is not valid and go back to the agents", async () => {
    const user = userEvent.setup();
    const { onDone } = renderEnrollment({ search: enrollmentLink({ signature: "" }) });

    expect(screen.getByText("Agent link not valid")).toBeVisible();
    expect(
      screen.getByText("This enrollment link is incomplete. Ask your agent for a new link."),
    ).toBeVisible();
    await user.press(screen.getByText("Go to Agents"));

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("should explain in the recovery wording why a recovery link is not valid", () => {
    renderEnrollment({
      search: enrollmentLink({ v: "3", recovery: "true", expiresAt: "2020-01-01T00:00:00Z" }),
    });

    expect(
      screen.getByText("This recovery link has expired. Start recovery again from your agent."),
    ).toBeVisible();
  });

  it("should not offer to add an agent that is already added", async () => {
    const user = userEvent.setup();
    const steps = fakeSteps();
    const { onOpenAgent } = renderEnrollment({
      search: enrollmentLink({ publicKey: existingProfile.agentPubkey.toUpperCase() }),
      steps,
    });

    expect(await screen.findByText("Agent already added")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-enrollment-approve")).toBeNull();
    await user.press(screen.getByText("Go to agent"));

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

  it("should review the recovery of an agent that is already added", async () => {
    renderEnrollment({
      search: enrollmentLink({ v: "3", publicKey: existingProfile.agentPubkey }),
    });

    expect(await screen.findByText("Recover agent")).toBeVisible();
    expect(screen.getByText("Review and approve agent")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-enrollment-accounts")).toBeNull();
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

    expect(await screen.findByText("Declined on your Ledger")).toBeVisible();
    expect(steps.saveProfile).not.toHaveBeenCalled();
    await user.press(screen.getByTestId("agent-intent-enrollment-approve"));
    expect(steps.runDeviceSteps).toHaveBeenCalledTimes(2);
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
    await user.press(await screen.findByText("Retry delivery"));

    expect(
      await screen.findByText("The encrypted result was delivered and acknowledged by your agent."),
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
  });
});
