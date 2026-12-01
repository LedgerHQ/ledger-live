import { fireEvent, render, screen, userEvent } from "@support/jest/devtools/native";
import type { ModularDrawerToolProps } from "../types";
import ModularDrawer from "./ModularDrawer";

const renderTool = (overrides: Partial<ModularDrawerToolProps> = {}) => {
  const flag = { label: "llmModularDrawer", enabled: false, setEnabled: jest.fn() };
  const run = jest.fn();
  const onToggle = jest.fn();
  const props: ModularDrawerToolProps = {
    flag,
    controls: [
      {
        kind: "toggle",
        id: "selection",
        label: "Account selection",
        value: true,
        onChange: onToggle,
      },
    ],
    actions: [{ id: "open", label: "Open Modular Drawer", run }],
    ...overrides,
  };
  render(<ModularDrawer {...props} />);
  return { flag, run, onToggle };
};

describe("ModularDrawer", () => {
  it("turns the flag on", () => {
    const { flag } = renderTool();

    fireEvent(screen.getByLabelText("Enabled"), "onCheckedChange", true);
    expect(flag.setEnabled).toHaveBeenCalledWith(true);
  });

  it("reports a host toggle", () => {
    const { onToggle } = renderTool();

    fireEvent(screen.getByLabelText("Account selection"), "onCheckedChange", false);
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it("opens with the elements picked", async () => {
    const user = userEvent.setup();
    const { run } = renderTool();

    await user.press(screen.getAllByText("Balance")[0]);
    await user.press(screen.getByText("Open Modular Drawer"));

    expect(run).toHaveBeenCalledWith({
      assetsLeft: "undefined",
      assetsRight: "balance",
      networksLeft: "undefined",
      networksRight: "undefined",
    });
  });
});
