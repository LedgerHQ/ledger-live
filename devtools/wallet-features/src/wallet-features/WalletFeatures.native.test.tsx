import { fireEvent, render, screen, userEvent } from "@support/jest/devtools/native";
import type { WalletFeaturesToolProps } from "../types";
import WalletFeatures from "./WalletFeatures";

const renderTool = (enabled = true) => {
  const setEnabled = jest.fn();
  const setParam = jest.fn();
  const setAll = jest.fn();
  const run = jest.fn();
  const props: WalletFeaturesToolProps = {
    flag: { label: "lwmWallet40", enabled, setEnabled, value: { enabled, params: { a: true } } },
    params: [
      { key: "lazyOnboarding", label: "Lazy Onboarding", enabled: true },
      { key: "earnSimulator", label: "Earn Simulator", enabled: false },
    ],
    setParam,
    setAll,
    actions: [{ id: "open", label: "Open Asset Detail", run }],
  };
  render(<WalletFeatures {...props} />);
  return { setEnabled, setParam, setAll, run };
};

describe("WalletFeatures", () => {
  it("turns the flag off", () => {
    const { setEnabled } = renderTool();

    fireEvent(screen.getByLabelText("Enabled"), "onCheckedChange", false);

    expect(setEnabled).toHaveBeenCalledWith(false);
  });

  it("turns a parameter on", () => {
    const { setParam } = renderTool();

    fireEvent(screen.getByLabelText("Earn Simulator"), "onCheckedChange", true);

    expect(setParam).toHaveBeenCalledWith("earnSimulator", true);
  });

  it("tags the parameters that are on", () => {
    renderTool();

    expect(screen.getAllByText("ON")).toHaveLength(1);
  });

  it("enables everything at once", async () => {
    const user = userEvent.setup();
    const { setAll } = renderTool();

    await user.press(screen.getByText("Enable All"));

    expect(setAll).toHaveBeenCalledWith(true);
  });

  it("runs an action of the host", async () => {
    const user = userEvent.setup();
    const { run } = renderTool();

    await user.press(screen.getByText("Open Asset Detail"));

    expect(run).toHaveBeenCalledTimes(1);
  });

  it("shows the flag value as JSON", async () => {
    const user = userEvent.setup();
    renderTool();

    expect(screen.queryByText(/"enabled": true/)).toBeNull();

    await user.press(screen.getByText("Show JSON"));

    expect(screen.getByText(/"enabled": true/)).toBeTruthy();
  });
});
