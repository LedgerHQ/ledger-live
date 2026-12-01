import { render, screen, within } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import type { ModularDrawerToolProps } from "../types";
import ModularDrawer from "./ModularDrawer";

const renderTool = (overrides: Partial<ModularDrawerToolProps> = {}) => {
  const flag = { label: "lldModularDrawer", enabled: false, setEnabled: jest.fn() };
  const run = jest.fn();
  const onChoice = jest.fn();
  const onToggle = jest.fn();
  const props: ModularDrawerToolProps = {
    flag,
    controls: [
      {
        kind: "choice",
        id: "entry",
        label: "Entry point",
        options: [
          { value: "addAccount", label: "Add Account" },
          { value: "liveApp", label: "Live App" },
        ],
        value: "addAccount",
        onChange: onChoice,
      },
      { kind: "toggle", id: "modal", label: "Reopen receive", value: false, onChange: onToggle },
    ],
    actions: [{ id: "open", label: "Open Drawer", run }],
    ...overrides,
  };
  render(<ModularDrawer {...props} />);
  return { flag, run, onChoice, onToggle };
};

describe("ModularDrawer", () => {
  it("turns the flag on", async () => {
    const { flag } = renderTool();

    await userEvent.click(screen.getByRole("switch", { name: "Enabled" }));
    expect(flag.setEnabled).toHaveBeenCalledWith(true);
  });

  it("reports a host choice and a host toggle", async () => {
    const { onChoice, onToggle } = renderTool();

    await userEvent.click(screen.getByRole("radio", { name: "Live App" }));
    await userEvent.click(screen.getByRole("switch", { name: "Reopen receive" }));

    expect(onChoice).toHaveBeenCalledWith("liveApp");
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it("opens with no element by default", async () => {
    const { run } = renderTool();

    await userEvent.click(screen.getByRole("button", { name: "Open Drawer" }));

    expect(run).toHaveBeenCalledWith({
      assetsLeft: "undefined",
      assetsRight: "undefined",
      networksLeft: "undefined",
      networksRight: "undefined",
    });
  });

  it("opens with the elements picked", async () => {
    const { run } = renderTool({
      initialElements: {
        assetsLeft: "undefined",
        assetsRight: "balance",
        networksLeft: "undefined",
        networksRight: "undefined",
      },
    });

    const assetsLeft = screen.getByLabelText("Assets: left element");
    await userEvent.click(within(assetsLeft).getByRole("radio", { name: "Apy" }));
    await userEvent.click(screen.getByRole("button", { name: "Open Drawer" }));

    expect(run).toHaveBeenCalledWith({
      assetsLeft: "apy",
      assetsRight: "balance",
      networksLeft: "undefined",
      networksRight: "undefined",
    });
  });

  it("hides the entry point section when the host declares no control", () => {
    renderTool({ controls: [] });

    expect(screen.queryByRole("heading", { name: "Entry point" })).not.toBeInTheDocument();
  });
});
