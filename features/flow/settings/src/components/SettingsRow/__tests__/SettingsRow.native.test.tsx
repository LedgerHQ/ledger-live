import React, { useState } from "react";
import { View } from "react-native";
import { render, screen, userEvent, within } from "@testing-library/react-native";
import { HiddenSettingsProvider } from "../../HiddenSettingsProvider/HiddenSettingsProvider";
import { matchesSettingsOption } from "../../../logic/settingsOptionSearch";
import { SettingsRow } from "../SettingsRow";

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
  it("shows the title and the description", () => {
    render(<SettingsRow title="Hide balance" description="Hide amounts" testID="settings-row" />);

    expect(screen.getByText("Hide balance")).toBeVisible();
    expect(screen.getByText("Hide amounts")).toBeVisible();
  });

  it("shows the description on up to two lines", () => {
    render(<SettingsRow title="Hide balance" description="Hide amounts" />);

    expect(screen.getByText("Hide amounts").parent).toHaveProp("numberOfLines", 2);
  });

  it("selects the row when it leads somewhere", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    render(<SettingsRow title="General" trailing={{ type: "chevron", onSelect }} testID="row" />);

    await user.press(screen.getByTestId("row"));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("does not select a disabled row", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    render(
      <SettingsRow
        title="General"
        trailing={{ type: "chevron", onSelect }}
        disabled
        testID="row"
      />,
    );

    await user.press(screen.getByTestId("row"));

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("steps the value of a stepper and reports the typed one in bounds", async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();
    render(
      <SettingsRow
        title="Number of confirmations"
        trailing={{
          type: "stepper",
          value: 2,
          min: 1,
          max: 6,
          onValueChange,
          decrementLabel: "Decrease",
          incrementLabel: "Increase",
        }}
        testID="row"
      />,
    );

    await user.press(screen.getByTestId("row-increment"));
    await user.clear(screen.getByTestId("row-input"));
    await user.type(screen.getByTestId("row-input"), "42", { submitEditing: true });

    expect(onValueChange.mock.calls).toEqual([[3], [6]]);
  });

  it("steps from the typed value when a button is pressed while the field keeps focus", async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();
    render(<ControlledStepper onValueChange={onValueChange} />);

    await user.type(screen.getByTestId("row-input"), "4", { skipBlur: true });
    await user.press(screen.getByTestId("row-decrement"));

    expect(onValueChange.mock.calls).toEqual([[5]]);
    expect(screen.getByTestId("row-input")).toHaveDisplayValue("5");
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
    await user.press(screen.getByTestId("row-submit"));

    expect(onChange).toHaveBeenCalledWith("a");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("disables the text input button when asked", () => {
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

    expect(screen.getByTestId("row-submit")).toHaveProp("disabled", true);
  });

  it("shows the segments, names them after the row and reports the chosen one", () => {
    const onSelectOption = jest.fn();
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
          onSelectOption,
        }}
        testID="row"
      />,
    );

    const control = screen.UNSAFE_getByProps({ selectedValue: "production" });
    expect(control.props.accessibilityLabel).toBe("Catalog provider");
    expect(screen.getByTestId("row-segment-production")).toHaveTextContent("Production");
    expect(screen.getByTestId("row-segment-custom")).toHaveTextContent("Custom");

    control.props.onSelectedChange("custom");
    expect(onSelectOption).toHaveBeenCalledWith("custom");
  });

  it("reports what is typed in the field under the row and submits it", async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();
    const onSubmit = jest.fn();
    render(
      <SettingsRow
        title="Catalog provider"
        field={{
          value: "",
          placeholder: "https://…",
          onValueChange,
          submit: { label: "Apply", onSelect: onSubmit },
        }}
        testID="row"
      />,
    );

    await user.type(screen.getByTestId("row-input"), "a");
    await user.press(screen.getByTestId("row-submit"));

    expect(onValueChange).toHaveBeenCalledWith("a");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("shows the message of the field and its busy button", () => {
    render(
      <SettingsRow
        title="Catalog provider"
        field={{
          value: "https://example.com",
          placeholder: "https://…",
          onValueChange: jest.fn(),
          helper: { text: "No apps found at this URL", status: "error" },
          submit: { label: "Apply", onSelect: jest.fn(), disabled: true, loading: true },
        }}
        testID="row"
      />,
    );

    expect(screen.getByTestId("row-input")).toHaveProp("helperText", "No apps found at this URL");
    expect(screen.getByTestId("row-input")).toHaveProp("status", "error");
    expect(screen.getByTestId("row-submit")).toHaveProp("loading", true);
    expect(screen.getByTestId("row-submit")).toHaveProp("disabled", true);
  });

  it("is not rendered when the app hides it", () => {
    render(
      <HiddenSettingsProvider rowsToHide={["myLedgerProvider"]}>
        <SettingsRow title="My Ledger provider" settingId="myLedgerProvider" testID="hidden-row" />
      </HiddenSettingsProvider>,
    );

    expect(screen.queryByTestId("hidden-row")).toBeNull();
  });

  it("names the toggle after the row", () => {
    render(
      <SettingsRow
        title="Hide balance"
        trailing={{ type: "toggle", value: false, onToggle: jest.fn() }}
        testID="hide-balance"
      />,
    );

    expect(screen.getByTestId("hide-balance-toggle")).toHaveProp(
      "accessibilityLabel",
      "Hide balance",
    );
  });

  it("flips the toggle when the whole row is pressed", async () => {
    const user = userEvent.setup();
    const onToggle = jest.fn();
    render(
      <SettingsRow
        title="Hide balance"
        trailing={{ type: "toggle", value: true, onToggle }}
        testID="hide-balance"
      />,
    );

    await user.press(screen.getByTestId("hide-balance"));

    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it("does not flip the toggle of a disabled row", async () => {
    const user = userEvent.setup();
    const onToggle = jest.fn();
    render(
      <SettingsRow
        title="Hide balance"
        trailing={{ type: "toggle", value: true, onToggle }}
        disabled
        testID="hide-balance"
      />,
    );

    await user.press(screen.getByTestId("hide-balance"));

    expect(onToggle).not.toHaveBeenCalled();
  });

  it("keeps the description link inert in a disabled row", async () => {
    const user = userEvent.setup();
    const onSelectLink = jest.fn();
    render(
      <SettingsRow
        title="Analytics"
        descriptionLink={{ label: "Learn more", onSelect: onSelectLink }}
        disabled
      />,
    );

    await user.press(screen.getByText("Learn more"));

    expect(onSelectLink).not.toHaveBeenCalled();
  });

  it("opens the description link of an enabled row", async () => {
    const user = userEvent.setup();
    const onSelectLink = jest.fn();
    render(
      <SettingsRow
        title="Analytics"
        descriptionLink={{ label: "Learn more", onSelect: onSelectLink }}
      />,
    );

    await user.press(screen.getByText("Learn more"));

    expect(onSelectLink).toHaveBeenCalledTimes(1);
  });

  it("shows the description link under the row, out of its fixed height", async () => {
    const user = userEvent.setup();
    const onSelectLink = jest.fn();
    render(
      <SettingsRow
        title="MEV protection"
        description="Enable for more reliable transactions on Ethereum."
        descriptionLink={{ label: "Learn more", onSelect: onSelectLink }}
        testID="mev-row"
      />,
    );

    expect(within(screen.getByTestId("mev-row")).queryByText("Learn more")).toBeNull();
    await user.press(screen.getByText("Learn more"));
    expect(onSelectLink).toHaveBeenCalledTimes(1);
  });

  it("shows a value", () => {
    render(<SettingsRow title="Version" trailing={{ type: "value", text: "4.2.0" }} />);

    expect(screen.getByText("4.2.0")).toBeVisible();
  });

  it("opens the options in a sheet from the current value", async () => {
    const user = userEvent.setup();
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
          onSelectOption: jest.fn(),
        }}
      />,
    );

    const trigger = screen.getByLabelText("Theme");
    expect(screen.getByText("Dark")).toBeVisible();
    expect(screen.getByTestId("queued-bottom-sheet")).toHaveProp("accessibilityState", {
      expanded: false,
    });

    await user.press(trigger);
    expect(screen.getByTestId("queued-bottom-sheet")).toHaveProp("accessibilityState", {
      expanded: true,
    });

    await user.press(screen.getByTestId("queued-bottom-sheet-dismiss"));
    expect(screen.getByTestId("queued-bottom-sheet")).toHaveProp("accessibilityState", {
      expanded: false,
    });
  });

  it("gives a long select its search, empty state, ticker filter and option descriptions", async () => {
    const user = userEvent.setup();
    render(
      <SettingsRow
        title="Currency"
        trailing={{
          type: "select",
          value: "EUR",
          options: [
            { value: "EUR", label: "Euro", description: "EUR" },
            { value: "BTC", label: "Bitcoin", description: "BTC" },
          ],
          onSelectOption: jest.fn(),
          search: { placeholder: "Search", emptyLabel: "No results" },
        }}
      />,
    );

    await user.press(screen.getByLabelText("Currency"));

    expect(screen.UNSAFE_getByProps({ placeholder: "Search" })).toBeTruthy();
    expect(screen.UNSAFE_getByProps({ title: "No results" })).toBeTruthy();
    expect(screen.UNSAFE_getByProps({ filter: matchesSettingsOption })).toBeTruthy();

    const list = screen.UNSAFE_getByProps({ value: "EUR", filter: matchesSettingsOption });
    expect(list.props.items).toContainEqual({ value: "BTC", label: "Bitcoin", description: "BTC" });
    const [content] = screen.UNSAFE_root.findAll(
      (node: Readonly<{ props: Readonly<{ renderItem?: unknown }> }>) =>
        typeof node.props.renderItem === "function",
    );
    render(content.props.renderItem({ value: "BTC", label: "Bitcoin", description: "BTC" }));
    expect(screen.getByText("Bitcoin")).toBeVisible();
    expect(screen.getByText("BTC")).toBeVisible();
  });

  it("shows the visual of each option, and of the selected one on the select", async () => {
    const user = userEvent.setup();
    render(
      <SettingsRow
        title="Crypto assets"
        trailing={{
          type: "select",
          value: "bitcoin",
          options: [
            { value: "bitcoin", label: "Bitcoin", leading: <View testID="bitcoin-icon" /> },
            { value: "ethereum", label: "Ethereum", leading: <View testID="ethereum-icon" /> },
          ],
          onSelectOption: jest.fn(),
        }}
      />,
    );

    const trigger = screen.getByLabelText("Crypto assets");
    expect(within(trigger).getByTestId("bitcoin-icon")).toBeVisible();

    await user.press(trigger);
    const [content] = screen.UNSAFE_root.findAll(
      (node: Readonly<{ props: Readonly<{ renderItem?: unknown }> }>) =>
        typeof node.props.renderItem === "function",
    );
    render(content.props.renderItem({ value: "ethereum", label: "Ethereum" }));
    expect(screen.getByTestId("ethereum-icon")).toBeVisible();
  });

  it("names the select sheet and the button after the row", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <SettingsRow
        title="Theme"
        trailing={{
          type: "select",
          value: "dark",
          options: [{ value: "dark", label: "Dark" }],
          onSelectOption: jest.fn(),
        }}
        testID="theme"
      />,
    );
    await user.press(screen.getByLabelText("Theme"));
    expect(screen.getByTestId("theme-sheet-header")).toBeVisible();
    expect(screen.getByTestId("theme-sheet-options")).toBeVisible();

    rerender(
      <SettingsRow
        title="Ledger Sync"
        trailing={{ type: "button", label: "Manage", onSelect: jest.fn() }}
        testID="sync"
      />,
    );
    expect(screen.getByTestId("sync-button")).toBeVisible();
  });

  it("leaves the select sheet and the button unnamed when the row has no testID", async () => {
    const user = userEvent.setup();
    render(
      <SettingsRow
        title="Theme"
        trailing={{
          type: "select",
          value: "dark",
          options: [{ value: "dark", label: "Dark" }],
          onSelectOption: jest.fn(),
        }}
      />,
    );
    await user.press(screen.getByLabelText("Theme"));

    expect(screen.queryByTestId("undefined-sheet-header")).toBeNull();
    expect(screen.queryByTestId("-sheet-header")).toBeNull();
  });

  it("runs the button action", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    render(
      <SettingsRow title="Ledger Sync" trailing={{ type: "button", label: "Manage", onSelect }} />,
    );

    await user.press(screen.getByText("Manage"));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("opens an external link from the whole row", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    render(
      <SettingsRow
        title="Support"
        trailing={{ type: "externalLink", onSelect }}
        testID="support"
      />,
    );

    await user.press(screen.getByTestId("support"));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("runs the action buttons and the items of the more menu sheet", async () => {
    const user = userEvent.setup();
    const onOpen = jest.fn();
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
              { label: "Export", onSelect: jest.fn(), testID: "row-export" },
              { label: "Delete", onSelect: onDelete, appearance: "red", testID: "row-delete" },
            ],
          },
        }}
        testID="row"
      />,
    );

    await user.press(screen.getByText("Open"));
    expect(onOpen).toHaveBeenCalledTimes(1);

    const menuButton = screen.getByTestId("row-menu");
    expect(menuButton).toHaveProp("accessibilityLabel", "More actions");
    await user.press(menuButton);
    expect(screen.getByTestId("row-menu-sheet")).toHaveProp("accessibilityState", {
      expanded: true,
    });
    expect(screen.getByTestId("row-delete")).toHaveProp("appearance", "red");

    await user.press(screen.getByTestId("row-delete"));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("row-menu-sheet")).toHaveProp("accessibilityState", {
      expanded: false,
    });
  });
});
