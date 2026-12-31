import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { Category, ToolKind } from "@devtools/registry";
import { makeTool } from "jest/fixtures";
import { mockDevToolsConfig } from "jest/test-utils";
import { DevToolsProvider } from "../../../context";
import { pinnedToolIdsStore } from "../../../utils/storedToolIds";
import { ToolPane } from "./ToolPane";

const tool = makeTool({
  id: "feature-flags",
  label: "Feature flags",
  desc: "Toggle remote flags",
  category: Category.CONFIGURATION,
  kind: ToolKind.SHARED,
  component: () => <div data-testid="tool-output">body</div>,
});

function renderPane(props: Parameters<typeof ToolPane>[0]) {
  return render(
    <DevToolsProvider value={mockDevToolsConfig([{ id: "feature-flags", config: {} }])}>
      <ToolPane {...props} />
    </DevToolsProvider>,
  );
}

describe("ToolPane", () => {
  beforeEach(() => {
    pinnedToolIdsStore.change(() => []);
  });

  it("shows the label, kind tag and description", () => {
    renderPane({ tool, variant: "main" });
    expect(screen.getByRole("heading", { name: "Feature flags" })).toBeVisible();
    expect(screen.getByText("shared")).toBeVisible();
    expect(screen.getByText("Toggle remote flags")).toBeVisible();
  });

  it("omits the description when the tool has none", () => {
    renderPane({ tool: { ...tool, desc: undefined }, variant: "main" });
    expect(screen.queryByText("Toggle remote flags")).not.toBeInTheDocument();
  });

  it("loads the tool body", async () => {
    renderPane({ tool, variant: "main" });
    expect(await screen.findByTestId("tool-output")).toBeVisible();
  });

  describe("main pane", () => {
    it("pins and unpins the tool", async () => {
      renderPane({ tool, variant: "main" });
      await userEvent.click(screen.getByRole("button", { name: "Pin tool" }));
      const unpin = await screen.findByRole("button", { name: "Unpin tool" });
      expect(unpin).toHaveAttribute("aria-pressed", "true");
      await userEvent.click(unpin);
      expect(await screen.findByRole("button", { name: "Pin tool" })).toBeVisible();
    });

    it("has no close split button", () => {
      renderPane({ tool, variant: "main" });
      expect(screen.queryByRole("button", { name: "Close split" })).not.toBeInTheDocument();
    });
  });

  describe("split pane", () => {
    it("closes the split instead of pinning", async () => {
      const onCloseSplit = jest.fn();
      renderPane({ tool, variant: "split", onCloseSplit });
      expect(screen.queryByRole("button", { name: /pin tool/i })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Close split" }));
      expect(onCloseSplit).toHaveBeenCalledTimes(1);
    });
  });
});
