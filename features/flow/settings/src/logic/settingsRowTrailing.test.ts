import {
  getSelectedOption,
  getSelectedOptionLabel,
  isPressableTrailing,
} from "./settingsRowTrailing";
import type { SettingsRowTrailing } from "../components/SettingsRow/SettingsRow.types";

const onSelect = jest.fn();

describe("isPressableTrailing", () => {
  it.each<SettingsRowTrailing>([
    { type: "chevron", onSelect },
    { type: "externalLink", onSelect },
  ])("is true for $type", trailing => {
    expect(isPressableTrailing(trailing)).toBe(true);
  });

  it.each<SettingsRowTrailing>([
    { type: "toggle", value: true, onToggle: jest.fn() },
    { type: "value", text: "1.0.0" },
    { type: "select", value: "a", options: [], onSelectOption: jest.fn() },
    { type: "button", label: "Manage", onSelect },
  ])("is false for $type", trailing => {
    expect(isPressableTrailing(trailing)).toBe(false);
  });

  it("is false without trailing", () => {
    expect(isPressableTrailing(undefined)).toBe(false);
  });
});

describe("getSelectedOptionLabel", () => {
  const options = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ];

  it("returns the label of the selected option", () => {
    expect(getSelectedOptionLabel(options, "dark")).toBe("Dark");
  });

  it("returns undefined for an unknown value", () => {
    expect(getSelectedOptionLabel(options, "system")).toBeUndefined();
  });

  it("returns the placeholder when no option is selected", () => {
    expect(getSelectedOptionLabel(options, "", "Pick a theme")).toBe("Pick a theme");
  });

  it("returns the selected label rather than the placeholder", () => {
    expect(getSelectedOptionLabel(options, "light", "Pick a theme")).toBe("Light");
  });

  it("returns the short label of the selected option when it has one", () => {
    expect(
      getSelectedOptionLabel([{ value: "EUR", label: "Euro", shortLabel: "EUR" }], "EUR"),
    ).toBe("EUR");
  });
});

describe("getSelectedOption", () => {
  const options = [
    { value: "bitcoin", label: "Bitcoin", leading: "bitcoin-icon" },
    { value: "ethereum", label: "Ethereum", leading: "ethereum-icon" },
  ];

  it("returns the selected option with its visual", () => {
    expect(getSelectedOption(options, "ethereum")).toEqual(options[1]);
  });

  it("returns undefined while nothing is selected", () => {
    expect(getSelectedOption(options, "")).toBeUndefined();
  });
});
