import React, { useEffect } from "react";
import { render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApdusTabView, type ApdusTabViewProps } from "./ApdusTabView";
import { asDesktopExport } from "./fixtures/logBuilders";
import { DECODE_DEPS_FIXTURE } from "./fixtures/registryFixture";
import { desktopEthereumSignRejected, transportTimeout } from "./fixtures/scenarios";
import type { LogLine } from "./fixtures/logBuilders";
import { useApdusTabViewModel, type ApdusTabViewModel } from "./useApdusTabViewModel";

jest.mock("@ledgerhq/lumen-ui-react", () => jest.requireActual("./fixtures/lumenMock").lumenMock);
jest.mock(
  "@ledgerhq/lumen-ui-react/symbols",
  () => jest.requireActual("./fixtures/lumenMock").lumenSymbolsMock,
);

function viewModelFor(lines: readonly LogLine[]): ApdusTabViewModel {
  const props = {
    logs: asDesktopExport(lines),
    deviceModelId: "stax",
    deviceVersion: "1.8.0",
    rawText: "=> b001000000\n<= 9000",
    rawHref: "data:text/plain;base64,raw",
    inspectorTheme: "chromeLight" as const,
  };
  return renderHook(() => useApdusTabViewModel(props, DECODE_DEPS_FIXTURE)).result.current;
}

function renderView(
  overrides: Partial<ApdusTabViewProps> = {},
  lines = desktopEthereumSignRejected,
) {
  const props: ApdusTabViewProps = {
    ...viewModelFor(lines),
    onModeChange: jest.fn(),
    onToggleRow: jest.fn(),
    onToggleSelected: jest.fn(),
    ...overrides,
  };
  return { ...render(<ApdusTabView {...props} />), props };
}

describe("ApdusTabView", () => {
  it("should show the translated mode selected by default", () => {
    renderView();
    expect(screen.getByRole("radiogroup", { name: "APDU view" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "Translated" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "Raw" })).toHaveAttribute("aria-checked", "false");
  });

  it("should show the device model and version at the top", () => {
    renderView();
    expect(screen.getByTestId("apdu-device")).toHaveTextContent("Device: stax · 1.8.0");
  });

  it("should not show a device line when the device is unknown", () => {
    renderView({ deviceSummary: undefined });
    expect(screen.queryByTestId("apdu-device")).toBeNull();
  });

  it("should ask for the raw mode when Raw is clicked", async () => {
    const user = userEvent.setup();
    const { props } = renderView();
    await user.click(screen.getByRole("radio", { name: "Raw" }));
    expect(props.onModeChange).toHaveBeenCalledWith("raw");
  });

  it("should offer the translated and .apdus downloads", () => {
    const { props } = renderView();
    const translated = screen.getByRole("link", { name: "Download translated" });
    expect(translated).toHaveAttribute("download", "apdus-translated.txt");
    expect(translated).toHaveAttribute("href", props.translatedHref);
    const apdus = screen.getByRole("link", { name: "Download .apdus" });
    expect(apdus).toHaveAttribute("download", "exchanges.apdus");
    expect(apdus).toHaveAttribute("href", props.apdusFileHref);
  });

  it("should list one row per group with the summary", () => {
    renderView();
    expect(screen.getByText("8 exchanges · 5 groups")).toBeVisible();
    expect(screen.getAllByTestId("apdu-row")).toHaveLength(5);
    expect(
      screen.getByText("signTransaction (3 chunks) → Rejected on device (6985)"),
    ).toBeVisible();
  });

  it("should ask to toggle a row when it is clicked anywhere on its header", async () => {
    const user = userEvent.setup();
    const { props } = renderView();
    await user.click(screen.getByText("openApp(Ethereum) → OK"));
    expect(props.onToggleRow).toHaveBeenCalledWith(props.rows[1].id);
  });

  it("should ask to toggle a row when its details button is pressed", async () => {
    const user = userEvent.setup();
    const { props } = renderView();
    await user.click(screen.getAllByRole("button", { name: "Show details" })[4]);
    expect(props.onToggleRow).toHaveBeenCalledWith(props.rows[4].id);
  });

  it("should show an empty state when no exchange was decoded", () => {
    renderView({ rows: [] });
    expect(screen.getByText("No complete APDU exchange in these logs.")).toBeVisible();
    expect(screen.queryAllByTestId("apdu-row")).toHaveLength(0);
  });

  it("should show one banner per notice", () => {
    renderView({}, transportTimeout);
    expect(screen.getByText("2 requests got no response")).toBeVisible();
  });

  it("should show the registry provenance and the generator warnings in the footer", () => {
    renderView();
    expect(screen.getByText("Names from 5 device kits and 5 legacy sources")).toBeVisible();
    expect(screen.getByText("2 generator warnings")).toBeVisible();
    expect(
      screen.getByText("@ledgerhq/device-management-kit 1.13.0 · 5 commands"),
    ).not.toBeVisible();
  });

  it("should hide the generator warnings when there are none", () => {
    renderView({ unresolved: [] });
    expect(screen.queryByText("2 generator warnings")).toBeNull();
  });

  it("should keep the raw text and its download when the mode is raw", () => {
    const { props } = renderView({ mode: "raw" });
    const download = screen.getByRole("link", { name: "Download apdus" });
    expect(download).toHaveAttribute("download", "apdus");
    expect(download).toHaveAttribute("href", props.rawHref);
    expect(screen.getByText(/=> b001000000/)).toBeVisible();
    expect(screen.queryByRole("link", { name: "Download translated" })).toBeNull();
    expect(screen.queryAllByTestId("apdu-row")).toHaveLength(0);
  });

  it("should not offer selection by default", () => {
    renderView();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("region", { name: "APDU selection" })).toBeNull();
  });

  it("should offer a checkbox per row and the selection bar when selection is enabled", async () => {
    const user = userEvent.setup();
    const viewModel = viewModelFor(desktopEthereumSignRejected);
    const { props } = renderView({
      selectable: true,
      selectedGroupIds: new Set([viewModel.rows[1].id]),
      selectionBar: <button type="button">Explain this exchange</button>,
    });
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(5);
    expect(checkboxes.map(checkbox => (checkbox as HTMLInputElement).checked)).toEqual([
      false,
      true,
      false,
      false,
      false,
    ]);
    const bar = screen.getByRole("region", { name: "APDU selection" });
    expect(bar).toBeVisible();
    expect(screen.getByRole("button", { name: "Explain this exchange" })).toBeVisible();
    await user.click(checkboxes[4]);
    expect(props.onToggleSelected).toHaveBeenCalledWith(viewModel.rows[4].id);
  });

  it("should keep the selection bar mounted but hidden in raw mode", () => {
    const unmounted = jest.fn();
    function SelectionBar() {
      useEffect(() => unmounted, []);
      return <button type="button">Explain this exchange</button>;
    }
    const { props, rerender } = renderView({ selectable: true, selectionBar: <SelectionBar /> });
    rerender(<ApdusTabView {...props} mode="raw" />);
    expect(unmounted).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "APDU selection" })).toBeNull();
    expect(screen.getByText("Explain this exchange")).not.toBeVisible();
    expect(screen.getByText(/=> b001000000/)).toBeVisible();
  });
});
