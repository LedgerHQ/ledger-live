import React from "react";
import { render, screen } from "@testing-library/react-native";
import { AgentAvatar } from "./AgentAvatar";

type RenderedChild = ReturnType<typeof screen.getByTestId> | string;

describe("AgentAvatar (Native)", () => {
  it("should draw every circle of the agent mark", () => {
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={48} />);

    expect(screen.getByTestId("agent-intent-avatar").children).toHaveLength(11);
  });

  it("should colour the highlighted circles with the palette", () => {
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={48} />);

    const colours = screen
      .getByTestId("agent-intent-avatar")
      .children.map((circle: RenderedChild) =>
        typeof circle === "string" ? circle : circle.props.style.backgroundColor,
      );
    expect(new Set(colours)).toEqual(new Set(["#CFEDC9", "#86D177"]));
  });

  it("should show a placeholder for an agent without a mark", () => {
    render(<AgentAvatar avatar={undefined} size={48} />);

    expect(screen.getByTestId("agent-intent-avatar-placeholder")).toBeVisible();
  });
});
