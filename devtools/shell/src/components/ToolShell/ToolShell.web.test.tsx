import { render, screen } from "@support/jest/devtools/web";
import { makeTool } from "jest/fixtures";
import { mockDevToolsConfig } from "jest/test-utils";
import { ToolShell } from "./ToolShell";
import { DevToolsProvider } from "../../context";
import { Category } from "@devtools/registry";

describe("ToolShell", () => {
  it("renders the tool component and forwards host-provided props via context", () => {
    const Component = jest.fn(({ greeting }: { greeting: string }) => (
      <div data-testid="tool-output">{greeting}</div>
    ));
    const tool = makeTool({
      id: "feature-flags",
      label: "Feature flags",
      category: Category.CONFIGURATION,
      component: Component,
    });

    render(
      <DevToolsProvider
        value={mockDevToolsConfig([{ id: "feature-flags", config: { greeting: "hello" } }])}
      >
        <ToolShell tool={tool} />
      </DevToolsProvider>,
    );

    expect(screen.getByTestId("tool-output")).toHaveTextContent("hello");
    expect(Component).toHaveBeenCalledWith(
      expect.objectContaining({ greeting: "hello" }),
      undefined,
    );
  });
});
