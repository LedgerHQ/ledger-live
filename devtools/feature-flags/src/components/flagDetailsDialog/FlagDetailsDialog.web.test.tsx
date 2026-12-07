import { fireEvent, render, screen } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import type { FlagDisplayState } from "../../types";
import { FlagDetailsDialog } from "./FlagDetailsDialog";
import type { FlagDetailsDialogProps } from "./FlagDetailsDialog";

const baseDisplay: FlagDisplayState = {
  id: "mockFeature",
  resolved: { enabled: false },
  isOverridden: false,
};

const resolvedJson = JSON.stringify({ enabled: false }, null, 2);

const makeProps = (overrides: Partial<FlagDetailsDialogProps> = {}): FlagDetailsDialogProps => ({
  setOverride: jest.fn(),
  display: baseDisplay,
  onClose: jest.fn(),
  clearOverride: jest.fn(),
  ...overrides,
});

describe("FlagDetailsDialog", () => {
  it("labels the dialog with the selected flag id", () => {
    render(<FlagDetailsDialog {...makeProps()} />);
    expect(screen.getByRole("dialog", { name: "mockFeature" })).toBeInTheDocument();
  });

  it("lists the params of the resolved value", () => {
    const display: FlagDisplayState = {
      ...baseDisplay,
      resolved: { enabled: true, params: { analyticsBanner: true, excludedCurrencyIds: [] } },
    };
    render(<FlagDetailsDialog {...makeProps({ display })} />);

    const params = screen.getByRole("region", { name: "Params" });
    expect(params).toHaveTextContent("1 active of 2");
    expect(params).toHaveTextContent("analyticsBanner");
    expect(params).toHaveTextContent("excludedCurrencyIds");
  });

  it("shows no params section for a flag without params", () => {
    render(<FlagDetailsDialog {...makeProps()} />);
    expect(screen.queryByRole("region", { name: "Params" })).not.toBeInTheDocument();
  });

  it("seeds the JSON editor with the resolved value", () => {
    render(<FlagDetailsDialog {...makeProps()} />);
    expect(screen.getByRole("textbox")).toHaveValue(resolvedJson);
  });

  it("calls onClose when the footer Cancel button is clicked", async () => {
    const onClose = jest.fn();
    const user = userEvent.setup();
    render(<FlagDetailsDialog {...makeProps({ onClose })} />);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape is pressed", async () => {
    const onClose = jest.fn();
    const user = userEvent.setup();
    render(<FlagDetailsDialog {...makeProps({ onClose })} />);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("disables Apply while the editor matches the resolved value", () => {
    render(<FlagDetailsDialog {...makeProps()} />);
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });

  it("enables Apply once the editor holds a different valid value", () => {
    render(<FlagDetailsDialog {...makeProps()} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: '{ "enabled": true }' } });
    expect(screen.getByRole("button", { name: "Apply" })).toBeEnabled();
  });

  it("applies the edited value via setOverride when Apply is clicked", async () => {
    const setOverride = jest.fn();
    const user = userEvent.setup();
    render(<FlagDetailsDialog {...makeProps({ setOverride })} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: '{ "enabled": true }' } });
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(setOverride).toHaveBeenCalledWith("mockFeature", { enabled: true });
  });

  it("toggles the flag via setOverride when the switch is clicked", async () => {
    const setOverride = jest.fn();
    const user = userEvent.setup();
    render(<FlagDetailsDialog {...makeProps({ setOverride })} />);
    await user.click(screen.getByRole("switch"));
    expect(setOverride).toHaveBeenCalledWith("mockFeature", { enabled: true });
  });

  it("does not show Restore when the flag is not overridden", () => {
    render(<FlagDetailsDialog {...makeProps()} />);
    expect(screen.queryByRole("button", { name: "Restore" })).not.toBeInTheDocument();
  });

  it("clears the override via clearOverride when Restore is clicked", async () => {
    const clearOverride = jest.fn();
    const user = userEvent.setup();
    render(
      <FlagDetailsDialog
        {...makeProps({ clearOverride, display: { ...baseDisplay, isOverridden: true } })}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Restore" }));
    expect(clearOverride).toHaveBeenCalledWith("mockFeature");
  });
});
