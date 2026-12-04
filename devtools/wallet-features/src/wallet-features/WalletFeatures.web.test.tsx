import { render, screen } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import type { WalletFeaturesToolProps } from "../types";
import WalletFeatures from "./WalletFeatures";

const renderTool = (overrides: Partial<WalletFeaturesToolProps> = {}, enabled = true) => {
  const setEnabled = jest.fn();
  const setParam = jest.fn();
  const setAll = jest.fn();
  const run = jest.fn();
  const props: WalletFeaturesToolProps = {
    flag: { label: "lwdWallet40", enabled, setEnabled, value: { enabled, params: { a: true } } },
    params: [
      { key: "earnUpselling", label: "Earn Upselling", enabled: true },
      { key: "earnSimulator", label: "Earn Simulator", enabled: false },
    ],
    setParam,
    setAll,
    actions: [{ id: "open", label: "Open Asset Detail", run }],
    ...overrides,
  };
  render(<WalletFeatures {...props} />);
  return { setEnabled, setParam, setAll, run };
};

describe("WalletFeatures", () => {
  it("turns the flag off", async () => {
    const { setEnabled } = renderTool();

    await userEvent.click(screen.getByRole("switch", { name: "Enabled" }));

    expect(setEnabled).toHaveBeenCalledWith(false);
  });

  it("turns a parameter on", async () => {
    const { setParam } = renderTool();

    await userEvent.click(screen.getByRole("switch", { name: "Earn Simulator" }));

    expect(setParam).toHaveBeenCalledWith("earnSimulator", true);
  });

  it("tags the parameters that are on", () => {
    renderTool();

    expect(screen.getAllByText("ON")).toHaveLength(1);
  });

  it("locks the parameters while the flag is off", () => {
    renderTool({}, false);

    expect(screen.getByRole("switch", { name: "Earn Upselling" })).toBeDisabled();
    expect(screen.queryByText("ON")).not.toBeInTheDocument();
  });

  it("enables and disables everything at once", async () => {
    const { setAll } = renderTool();

    await userEvent.click(screen.getByRole("button", { name: "Enable All" }));
    await userEvent.click(screen.getByRole("button", { name: "Disable All" }));

    expect(setAll).toHaveBeenNthCalledWith(1, true);
    expect(setAll).toHaveBeenNthCalledWith(2, false);
  });

  it("has nothing left to enable once the flag and every parameter are on", () => {
    renderTool({
      params: [{ key: "earnUpselling", label: "Earn Upselling", enabled: true }],
    });

    expect(screen.getByRole("button", { name: "Enable All" })).toBeDisabled();
  });

  it("has nothing to disable while the flag is off", () => {
    renderTool({}, false);

    expect(screen.getByRole("button", { name: "Disable All" })).toBeDisabled();
  });

  it("runs an action of the host", async () => {
    const { run } = renderTool();

    await userEvent.click(screen.getByRole("button", { name: "Open Asset Detail" }));

    expect(run).toHaveBeenCalledTimes(1);
  });

  it("shows and hides the flag value as JSON", async () => {
    renderTool();

    expect(screen.queryByText(/"enabled": true/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show JSON" }));
    expect(screen.getByText(/"enabled": true/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Hide JSON" }));
    expect(screen.queryByText(/"enabled": true/)).not.toBeInTheDocument();
  });
});
