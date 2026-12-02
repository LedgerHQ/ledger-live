import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { decodeApduLogs } from "./decode";
import { DEFAULT_DECODE_DEPS } from "./defaults";
import { expectSilentConsole } from "./fixtures/consoleSpies";
import { asDesktopExport } from "./fixtures/logBuilders";
import { formatGroupTitle } from "./grouping";
import { desktopEthereumSignRejected } from "./fixtures/scenarios";
import { withNodeWebCrypto } from "./fixtures/webCrypto";
import { ApdusTab } from "./index";

jest.mock("@ledgerhq/lumen-ui-react", () => jest.requireActual("./fixtures/lumenMock").lumenMock);
jest.mock(
  "@ledgerhq/lumen-ui-react/symbols",
  () => jest.requireActual("./fixtures/lumenMock").lumenSymbolsMock,
);

const SENTENCE_SHAPE = /^(OS|Ethereum|Unknown app)[^·]* · .+ → /;
const LOGS = asDesktopExport(desktopEthereumSignRejected);
const LINE_RANGES = LOGS.map((_, index) => ({ from: index + 2, to: index + 2 }));

function renderTab() {
  render(
    <ApdusTab
      logs={LOGS}
      rawText=""
      rawHref=""
      inspectorTheme="chromeLight"
      deviceModelId="stax"
      deviceVersion="1.8.0"
      lineRanges={LINE_RANGES}
    />,
  );
  return userEvent.setup();
}

describe("ApdusTab", () => {
  expectSilentConsole();

  it("should render one row per decoded group with the installed registry", () => {
    const { groups } = decodeApduLogs(LOGS, DEFAULT_DECODE_DEPS);
    renderTab();
    const rows = screen.getAllByTestId("apdu-row");
    expect(groups.length).toBeGreaterThan(0);
    expect(rows).toHaveLength(groups.length);
    groups.forEach((group, index) => {
      expect(group.sentence).toMatch(SENTENCE_SHAPE);
      expect(within(rows[index]).getByText(formatGroupTitle(group))).toBeVisible();
    });
  });

  it("should show the device, the entry numbers and the file lines", () => {
    renderTab();
    expect(screen.getByTestId("apdu-device")).toHaveTextContent("Device: stax · 1.8.0");
    const [first] = screen.getAllByTestId("apdu-row-meta");
    expect(first).toHaveTextContent("Entries #14–#22");
    expect(first).toHaveTextContent("Lines 16–24");
    expect(first).toHaveTextContent("OS 1.8.0");
  });

  it("should open a row when its title is clicked", async () => {
    const user = renderTab();
    const [first] = screen.getAllByTestId("apdu-row");
    await user.click(within(first).getByText(/^getAppAndVersion/));
    expect(within(first).getAllByTestId("apdu-exchange-details").length).toBeGreaterThan(0);
  });

  it("should select every row with Select all and disable it afterwards", async () => {
    const user = renderTab();
    const bar = screen.getByRole("region", { name: "APDU selection" });
    await user.click(within(bar).getByRole("button", { name: "Select all" }));
    screen
      .getAllByTestId("apdu-row")
      .forEach(row => expect(within(row).getByRole("checkbox")).toBeChecked());
    expect(within(bar).getByText(/^5 items, 8 exchanges selected$/)).toBeVisible();
    expect(within(bar).getByRole("button", { name: "Select all" })).toBeDisabled();
    await user.click(within(bar).getByRole("button", { name: "Clear" }));
    expect(within(bar).getByRole("button", { name: "Select all" })).toBeEnabled();
  });

  it("should offer a checkbox per row and the Explain selection bar", () => {
    renderTab();
    const rows = screen.getAllByTestId("apdu-row");
    rows.forEach(row => expect(within(row).getByRole("checkbox")).not.toBeChecked());
    const bar = screen.getByRole("region", { name: "APDU selection" });
    expect(within(bar).getByText("Select exchanges to explain them with Claude")).toBeVisible();
    expect(within(bar).getByRole("button", { name: "Explain this exchange" })).toBeDisabled();
  });

  it("should count the selected rows and clear them from the selection bar", async () => {
    const user = renderTab();
    const [first, second] = screen.getAllByTestId("apdu-row");
    await user.click(within(first).getByRole("checkbox"));
    await user.click(within(second).getByRole("checkbox"));
    const bar = screen.getByRole("region", { name: "APDU selection" });
    expect(within(bar).getByText(/^2 items, \d+ exchanges selected$/)).toBeVisible();
    await user.click(within(bar).getByRole("button", { name: "Clear" }));
    screen
      .getAllByTestId("apdu-row")
      .forEach(row => expect(within(row).getByRole("checkbox")).not.toBeChecked());
  });

  describe("with Web Crypto", () => {
    withNodeWebCrypto();

    it("should explain the selected row with the device model of the logs", async () => {
      const user = renderTab();
      const [first] = screen.getAllByTestId("apdu-row");
      await user.click(within(first).getByRole("checkbox"));
      await user.click(screen.getByRole("button", { name: "Explain this exchange" }));
      expect(screen.getByRole("heading", { name: "Explain with Claude" })).toBeVisible();
      const userTurn = await screen.findByLabelText("User turn");
      expect(userTurn.textContent).toContain('"device": "stax"');
    });
  });
});
