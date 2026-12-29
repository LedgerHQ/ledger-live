import React from "react";
import { render, screen } from "@testing-library/react-native";
import { AgentSourceLogo } from "./AgentSourceLogo";

describe("AgentSourceLogo (Native)", () => {
  it.each([
    "openclaw",
    "hermes",
    "claude-code",
    "codex",
    "cursor",
    "muse",
    "grok-bot",
    "claude-duet",
    "openai-dots",
  ])("should draw the %s logo", source => {
    render(<AgentSourceLogo source={source} size={16} />);

    expect(screen.getByTestId(`agent-intent-source-logo-${source}`)).toBeVisible();
  });

  it.each([
    [16, 4],
    [20, 4],
    [40, 9],
  ] as const)("should round an app icon logo drawn at %i by %i", (size, radius) => {
    render(<AgentSourceLogo source="muse" size={size} />);

    expect(screen.getByTestId("agent-intent-source-logo-muse")).toHaveStyle({
      width: size,
      borderRadius: radius,
    });
  });

  it("should show a generic mark for a source it has no logo for", () => {
    render(<AgentSourceLogo source="my-bot" size={16} />);

    expect(screen.getByTestId("agent-intent-source-logo-unknown")).toBeVisible();
  });

  it("should not take an object property name for a known source", () => {
    render(<AgentSourceLogo source="constructor" size={16} />);

    expect(screen.getByTestId("agent-intent-source-logo-unknown")).toBeVisible();
  });
});
