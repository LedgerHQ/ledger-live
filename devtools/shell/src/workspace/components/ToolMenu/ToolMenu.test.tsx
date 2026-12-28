import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import type { ToolId } from "@devtools/registry";
import { ToolMenu } from "./ToolMenu";

const groups = [
  {
    key: "debugging",
    title: "Debugging",
    tools: [
      { id: "env" as ToolId, label: "Environment variables" },
      { id: "feature-flags" as ToolId, label: "Feature flags" },
    ],
  },
];

describe("ToolMenu", () => {
  it("lists the groups and their tools once opened", async () => {
    render(<ToolMenu groups={groups} onOpen={jest.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Browse tools" }));
    expect(screen.getByText("Debugging")).toBeVisible();
    expect(screen.getByRole("button", { name: "Feature flags" })).toBeVisible();
  });

  it("opens the picked tool and closes", async () => {
    const onOpen = jest.fn();
    render(<ToolMenu groups={groups} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("button", { name: "Browse tools" }));
    await userEvent.click(screen.getByRole("button", { name: "Feature flags" }));
    expect(onOpen).toHaveBeenCalledWith("feature-flags");
    expect(screen.queryByTestId("tool-menu")).not.toBeInTheDocument();
  });

  it("marks the focused tool as current", async () => {
    render(<ToolMenu groups={groups} focusedToolId={"env" as ToolId} onOpen={jest.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Browse tools" }));
    expect(screen.getByRole("button", { name: "Environment variables" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
