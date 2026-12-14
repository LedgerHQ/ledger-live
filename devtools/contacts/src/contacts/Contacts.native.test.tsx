import { fireEvent, render, screen, userEvent } from "@support/jest/devtools/native";
import type { ContactsToolProps } from "../types";
import Contacts from "./Contacts";

const renderTool = (enabled = true) => {
  const fns = {
    setEnabled: jest.fn(),
    setNewBadge: jest.fn(),
    setFamilies: jest.fn(),
    applyFamiliesInput: jest.fn(),
    applyExcludedInput: jest.fn(),
    setIntroductionDismissed: jest.fn(),
    loadSamples: jest.fn(),
    loadFromSendHistory: jest.fn(),
    clearContacts: jest.fn(),
    restoreDefaults: jest.fn(),
  };
  const props: ContactsToolProps = {
    flag: {
      label: "lwmContacts",
      enabled,
      setEnabled: fns.setEnabled,
      value: { enabled, params: { newBadge: true } },
    },
    newBadge: { value: true, setValue: fns.setNewBadge },
    families: {
      value: ["evm"],
      presets: [{ id: "evm-only", label: "EVM only", families: ["evm"] }],
      setValue: fns.setFamilies,
      applyInput: fns.applyFamiliesInput,
    },
    excludedCurrencyIds: { value: [], applyInput: fns.applyExcludedInput },
    introductionDismissed: { value: true, setValue: fns.setIntroductionDismissed },
    actions: {
      loadSamples: fns.loadSamples,
      loadFromSendHistory: fns.loadFromSendHistory,
      clearContacts: fns.clearContacts,
      restoreDefaults: fns.restoreDefaults,
    },
  };
  render(<Contacts {...props} />);
  return fns;
};

describe("Contacts", () => {
  it("turns the flag off", () => {
    const { setEnabled } = renderTool();

    fireEvent(screen.getByLabelText("Enabled"), "onCheckedChange", false);

    expect(setEnabled).toHaveBeenCalledWith(false);
  });

  it("turns the new badge off", () => {
    const { setNewBadge } = renderTool();

    fireEvent(screen.getByLabelText("New badge"), "onCheckedChange", false);

    expect(setNewBadge).toHaveBeenCalledWith(false);
  });

  it("selects a preset of address families", async () => {
    const user = userEvent.setup();
    const { setFamilies } = renderTool();

    await user.press(screen.getByText("EVM only"));

    expect(setFamilies).toHaveBeenCalledWith(["evm"]);
  });

  it("applies the edited address families", async () => {
    const user = userEvent.setup();
    const { applyFamiliesInput } = renderTool();

    fireEvent.changeText(screen.getByLabelText("Eligible address families"), "evm, tron");
    await user.press(screen.getAllByText("Apply")[0]);

    expect(applyFamiliesInput).toHaveBeenCalledWith("evm, tron");
  });

  it("shows the introduction again when it is switched on", () => {
    const { setIntroductionDismissed } = renderTool();

    fireEvent(screen.getByLabelText("Show Contacts feature introduction"), "onCheckedChange", true);

    expect(setIntroductionDismissed).toHaveBeenCalledWith(false);
  });

  it("loads the sample contacts", async () => {
    const user = userEvent.setup();
    const { loadSamples } = renderTool();

    await user.press(screen.getByText("Load sample contacts"));

    expect(loadSamples).toHaveBeenCalledTimes(1);
  });

  it("shows the flag value as JSON", async () => {
    const user = userEvent.setup();
    renderTool();

    expect(screen.queryByText(/"newBadge": true/)).toBeNull();

    await user.press(screen.getByText("Show JSON"));

    expect(screen.getByText(/"newBadge": true/)).toBeTruthy();
  });
});
