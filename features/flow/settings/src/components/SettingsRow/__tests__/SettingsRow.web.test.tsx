import React, { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HiddenSettingsProvider } from "../../HiddenSettingsProvider/HiddenSettingsProvider";
import { SettingsRow } from "../SettingsRow";

const renderStepper = (value: number, onValueChange = jest.fn()) => {
  render(
    <SettingsRow
      title="Number of confirmations"
      trailing={{
        type: "stepper",
        value,
        min: 1,
        max: 6,
        onValueChange,
        decrementLabel: "Decrease",
        incrementLabel: "Increase",
      }}
      testID="row"
    />,
  );
  return onValueChange;
};

function ControlledStepper({
  onValueChange,
}: Readonly<{ onValueChange: (value: number) => void }>) {
  const [value, setValue] = useState(2);
  return (
    <SettingsRow
      title="Number of confirmations"
      trailing={{
        type: "stepper",
        value,
        min: 1,
        max: 6,
        onValueChange: next => {
          onValueChange(next);
          setValue(next);
        },
        decrementLabel: "Decrease",
        incrementLabel: "Increase",
      }}
      testID="row"
    />
  );
}

describe("SettingsRow", () => {
  it("shows the title, the description and the description link", async () => {
    const user = userEvent.setup();
    const onSelectLink = jest.fn();
    render(
      <SettingsRow
        title="MEV protection"
        description="Enable for more reliable transactions"
        descriptionLink={{ label: "Learn more", onSelect: onSelectLink }}
        testID="settings-row"
      />,
    );

    expect(screen.getByText("MEV protection")).toBeVisible();
    expect(screen.getByText("Enable for more reliable transactions")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Learn more" }));
    expect(onSelectLink).toHaveBeenCalledTimes(1);
  });

  it("selects the row when it leads somewhere", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    render(
      <SettingsRow title="Crypto assets" trailing={{ type: "chevron", onSelect }} testID="row" />,
    );

    await user.click(screen.getByTestId("row"));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("does not select a disabled row", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    render(
      <SettingsRow
        title="Crypto assets"
        trailing={{ type: "externalLink", onSelect }}
        disabled
        testID="row"
      />,
    );

    await user.click(screen.getByTestId("row"));

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("shows a toggle", () => {
    render(
      <SettingsRow
        title="Hide balance"
        trailing={{ type: "toggle", value: false, onToggle: jest.fn() }}
        testID="row"
      />,
    );

    expect(screen.getByTestId("row-toggle")).toHaveAttribute("aria-label", "Hide balance");
  });

  it("leaves the toggle to its switch on desktop", async () => {
    const user = userEvent.setup();
    const onToggle = jest.fn();
    render(
      <SettingsRow
        title="Hide balance"
        trailing={{ type: "toggle", value: false, onToggle }}
        testID="row"
      />,
    );

    await user.click(screen.getByText("Hide balance"));

    expect(onToggle).not.toHaveBeenCalled();
  });

  it("shows a value", () => {
    render(<SettingsRow title="Version" trailing={{ type: "value", text: "2.140.0" }} />);

    expect(screen.getByText("2.140.0")).toBeVisible();
  });

  it("shows the selected option and reports the new one", async () => {
    const user = userEvent.setup();
    const onSelectOption = jest.fn();
    render(
      <SettingsRow
        title="Theme"
        trailing={{
          type: "select",
          value: "dark",
          options: [
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ],
          onSelectOption,
        }}
      />,
    );

    expect(screen.getByLabelText("Theme")).toHaveTextContent("Dark");
    expect(screen.getByRole("option", { name: "Dark" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("option", { name: "Light" }));
    expect(onSelectOption).toHaveBeenCalledWith("light");
  });

  it("shows the visual of each option in the list", () => {
    render(
      <SettingsRow
        title="Crypto assets"
        trailing={{
          type: "select",
          value: "bitcoin",
          options: [
            { value: "bitcoin", label: "Bitcoin", leading: <span data-testid="bitcoin-icon" /> },
            { value: "ethereum", label: "Ethereum", leading: <span data-testid="ethereum-icon" /> },
          ],
          onSelectOption: jest.fn(),
        }}
      />,
    );

    expect(
      within(screen.getByRole("option", { name: "Ethereum" })).getByTestId("ethereum-icon"),
    ).toBeVisible();
  });

  it("shows the placeholder of a select while nothing is selected", () => {
    render(
      <SettingsRow
        title="Crypto assets"
        trailing={{
          type: "select",
          value: "",
          options: [{ value: "bitcoin", label: "Bitcoin" }],
          onSelectOption: jest.fn(),
          placeholder: "Select crypto asset",
        }}
      />,
    );

    expect(screen.getByLabelText("Crypto assets")).toHaveTextContent("Select crypto asset");
  });

  describe("stepper", () => {
    it("steps the value with its buttons", async () => {
      const user = userEvent.setup();
      const onValueChange = renderStepper(2);

      await user.click(screen.getByRole("button", { name: "Increase" }));
      await user.click(screen.getByRole("button", { name: "Decrease" }));

      expect(onValueChange.mock.calls).toEqual([[3], [1]]);
    });

    it("disables the buttons at the bounds", () => {
      renderStepper(1);

      expect(screen.getByRole("button", { name: "Decrease" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Increase" })).toBeEnabled();
    });

    it("reports the typed value in bounds when the user submits it", async () => {
      const user = userEvent.setup();
      const onValueChange = renderStepper(2);

      await user.clear(screen.getByLabelText("Number of confirmations"));
      await user.type(screen.getByLabelText("Number of confirmations"), "42{Enter}");

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenCalledWith(6);
    });

    it("steps from the typed value when a button is clicked while editing", async () => {
      const user = userEvent.setup();
      const onValueChange = jest.fn();
      render(<ControlledStepper onValueChange={onValueChange} />);

      await user.clear(screen.getByLabelText("Number of confirmations"));
      await user.type(screen.getByLabelText("Number of confirmations"), "4");
      await user.click(screen.getByRole("button", { name: "Increase" }));

      expect(onValueChange.mock.calls).toEqual([[4], [5]]);
      expect(screen.getByLabelText("Number of confirmations")).toHaveValue("5");
    });

    it("keeps the value when the user leaves the field empty", async () => {
      const user = userEvent.setup();
      const onValueChange = renderStepper(2);

      await user.clear(screen.getByLabelText("Number of confirmations"));
      await user.tab();

      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByLabelText("Number of confirmations")).toHaveValue("2");
    });
  });

  it("calls the button action", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    render(
      <SettingsRow title="Wallet sync" trailing={{ type: "button", label: "Manage", onSelect }} />,
    );

    await user.click(screen.getByRole("button", { name: "Manage" }));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("reports what is typed in the text input and submits it", async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const onSubmit = jest.fn();
    render(
      <SettingsRow
        title="Exchange provider info"
        trailing={{
          type: "textInput",
          value: "",
          placeholder: "Provider info",
          onValueChange: onChange,
          submit: { label: "Apply", onSelect: onSubmit },
        }}
        testID="row"
      />,
    );

    await user.type(screen.getByTestId("row-input"), "a");
    await user.click(screen.getByTestId("row-submit"));

    expect(onChange).toHaveBeenCalledWith("a");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("does not submit the text input while its button is disabled", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(
      <SettingsRow
        title="Exchange provider info"
        trailing={{
          type: "textInput",
          value: "",
          placeholder: "Provider info",
          onValueChange: jest.fn(),
          submit: { label: "Apply", onSelect: onSubmit, disabled: true },
        }}
        testID="row"
      />,
    );

    await user.click(screen.getByTestId("row-submit"));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows one segment per option", () => {
    render(
      <SettingsRow
        title="Catalog provider"
        trailing={{
          type: "segmented",
          value: "production",
          options: [
            { value: "production", label: "Production" },
            { value: "custom", label: "Custom" },
          ],
          onSelectOption: jest.fn(),
        }}
        testID="row"
      />,
    );

    expect(screen.getByTestId("row-segment-production")).toHaveTextContent("Production");
    expect(screen.getByTestId("row-segment-custom")).toHaveTextContent("Custom");
  });

  it("reports what is typed in the field under the row and submits it", async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();
    const onSubmit = jest.fn();
    render(
      <SettingsRow
        title="Catalog provider"
        description="Apps catalog used by Ledger Wallet"
        field={{
          value: "",
          placeholder: "https://…",
          onValueChange,
          submit: { label: "Apply", onSelect: onSubmit },
        }}
        testID="row"
      />,
    );

    expect(screen.getByText("Apps catalog used by Ledger Wallet")).toBeVisible();
    await user.type(screen.getByTestId("row-input"), "a");
    await user.click(screen.getByTestId("row-submit"));

    expect(onValueChange).toHaveBeenCalledWith("a");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("does not submit the field while its button is disabled", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(
      <SettingsRow
        title="Catalog provider"
        field={{
          value: "https://example.com",
          placeholder: "https://…",
          onValueChange: jest.fn(),
          submit: { label: "Apply", onSelect: onSubmit, disabled: true },
        }}
        testID="row"
      />,
    );

    await user.click(screen.getByTestId("row-submit"));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("opens the picker of the row, named with its value", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    render(
      <SettingsRow
        title="Region"
        trailing={{ type: "picker", label: "France (French)", onSelect }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Region, France (French)" }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByText("France (French)")).toBeVisible();
  });

  it("is not rendered when the app hides it", () => {
    render(
      <HiddenSettingsProvider rowsToHide={["mockAppUpdate"]}>
        <SettingsRow title="Mock app update" settingId="mockAppUpdate" testID="hidden-row" />
        <SettingsRow title="My Ledger provider" settingId="myLedgerProvider" testID="shown-row" />
      </HiddenSettingsProvider>,
    );

    expect(screen.queryByTestId("hidden-row")).not.toBeInTheDocument();
    expect(screen.getByTestId("shown-row")).toBeVisible();
  });

  it("runs the action buttons and the items of the more menu", async () => {
    const user = userEvent.setup();
    const onOpen = jest.fn();
    const onExport = jest.fn();
    const onDelete = jest.fn();
    render(
      <SettingsRow
        title="My dapp"
        trailing={{
          type: "actions",
          buttons: [{ label: "Open", onSelect: onOpen, appearance: "accent" }],
          menu: {
            label: "More actions",
            items: [
              { label: "Export", onSelect: onExport },
              { label: "Delete", onSelect: onDelete, appearance: "red", testID: "row-delete" },
            ],
          },
        }}
        testID="row"
      />,
    );

    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("button", { name: "More actions" })).toHaveAttribute(
      "data-testid",
      "row-menu",
    );
    await user.click(screen.getByText("Export"));
    await user.click(screen.getByTestId("row-delete"));

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onExport).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("row-delete")).toHaveAttribute("appearance", "red");
  });

  it("shows the action buttons without a more menu when the row has none", () => {
    render(
      <SettingsRow
        title="Add a local app"
        trailing={{
          type: "actions",
          buttons: [
            { label: "Browse", onSelect: jest.fn() },
            { label: "Create", onSelect: jest.fn(), appearance: "accent" },
          ],
        }}
        testID="row"
      />,
    );

    expect(screen.getByRole("button", { name: "Browse" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Create" })).toBeVisible();
    expect(screen.queryByTestId("row-menu")).toBeNull();
  });
});
