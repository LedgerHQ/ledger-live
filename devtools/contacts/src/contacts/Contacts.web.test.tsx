import { render, screen } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import type { ContactsToolProps } from "../types";
import Contacts from "./Contacts";

const renderTool = (enabled = true, overrides: Partial<ContactsToolProps> = {}) => {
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
      label: "lwdContacts",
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
    excludedCurrencyIds: { value: ["bitcoin"], applyInput: fns.applyExcludedInput },
    introductionDismissed: { value: true, setValue: fns.setIntroductionDismissed },
    actions: {
      loadSamples: fns.loadSamples,
      loadFromSendHistory: fns.loadFromSendHistory,
      clearContacts: fns.clearContacts,
      restoreDefaults: fns.restoreDefaults,
    },
    ...overrides,
  };
  render(<Contacts {...props} />);
  return fns;
};

describe("Contacts", () => {
  it("turns the flag off", async () => {
    const { setEnabled } = renderTool();

    await userEvent.click(screen.getByRole("switch", { name: "Enabled" }));

    expect(setEnabled).toHaveBeenCalledWith(false);
  });

  it("turns the new badge off", async () => {
    const { setNewBadge } = renderTool();

    await userEvent.click(screen.getByRole("switch", { name: "New badge" }));

    expect(setNewBadge).toHaveBeenCalledWith(false);
  });

  it("locks the parameters while the flag is off", () => {
    renderTool(false);

    expect(screen.getByRole("switch", { name: "New badge" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "EVM only" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Eligible address families" })).toBeDisabled();
  });

  it("selects a preset of address families", async () => {
    const { setFamilies } = renderTool();

    await userEvent.click(screen.getByRole("button", { name: "EVM only" }));

    expect(setFamilies).toHaveBeenCalledWith(["evm"]);
  });

  it("applies the edited address families", async () => {
    const { applyFamiliesInput } = renderTool();
    const input = screen.getByRole("textbox", { name: "Eligible address families" });

    await userEvent.clear(input);
    await userEvent.type(input, "evm, tron");
    await userEvent.click(screen.getAllByRole("button", { name: "Apply" })[0]);

    expect(applyFamiliesInput).toHaveBeenCalledWith("evm, tron");
  });

  it("cannot apply an empty list of address families", async () => {
    renderTool();

    await userEvent.clear(screen.getByRole("textbox", { name: "Eligible address families" }));

    expect(screen.getAllByRole("button", { name: "Apply" })[0]).toBeDisabled();
  });

  it("applies the edited excluded currency ids, even when empty", async () => {
    const { applyExcludedInput } = renderTool();

    await userEvent.clear(screen.getByRole("textbox", { name: "Excluded currency IDs" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Apply" })[1]);

    expect(applyExcludedInput).toHaveBeenCalledWith("");
  });

  it("shows the introduction again when it is switched on", async () => {
    const { setIntroductionDismissed } = renderTool();

    await userEvent.click(
      screen.getByRole("switch", { name: "Show Contacts feature introduction" }),
    );

    expect(setIntroductionDismissed).toHaveBeenCalledWith(false);
  });

  it.each([
    ["Load sample contacts", "loadSamples"],
    ["Load contacts from send history", "loadFromSendHistory"],
    ["Clear contacts", "clearContacts"],
    ["Reset flag override", "restoreDefaults"],
  ] as const)("runs the %s action", async (label, action) => {
    const fns = renderTool();

    await userEvent.click(screen.getByRole("button", { name: label }));

    expect(fns[action]).toHaveBeenCalledTimes(1);
  });

  it("shows and hides the flag value as JSON", async () => {
    renderTool();

    expect(screen.queryByText(/"newBadge": true/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show JSON" }));
    expect(screen.getByText(/"newBadge": true/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Hide JSON" }));
    expect(screen.queryByText(/"newBadge": true/)).not.toBeInTheDocument();
  });
});
