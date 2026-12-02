import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as aiClaude from "@shared/ai-claude";
import type { ClaudeTextRequest, ClaudeTextResult } from "@shared/ai-claude";
import LogsViewer from "./logsviewer";
import { expectSilentConsole } from "./logsviewer-apdus/fixtures/consoleSpies";
import { asDesktopExport } from "./logsviewer-apdus/fixtures/logBuilders";
import { desktopEthereumSignRejected } from "./logsviewer-apdus/fixtures/scenarios";
import { withNodeWebCrypto } from "./logsviewer-apdus/fixtures/webCrypto";

jest.mock(
  "@ledgerhq/lumen-ui-react",
  () => jest.requireActual("./logsviewer-apdus/fixtures/lumenMock").lumenMock,
);
jest.mock(
  "@ledgerhq/lumen-ui-react/symbols",
  () => jest.requireActual("./logsviewer-apdus/fixtures/lumenMock").lumenSymbolsMock,
);
jest.mock("../logic/syncAccount", () => ({ syncAccount: jest.fn() }));
jest.mock("@shared/ai-claude", () => ({
  __esModule: true,
  ...jest.requireActual("@shared/ai-claude"),
}));

const KEY = `sk-ant-api03-${"k".repeat(40)}`;
const DEVICE_LOG = {
  type: "device-info",
  message: "device info",
  data: { deviceModelId: "stax", deviceVersion: "1.8.0", modelIdList: ["stax"] },
};
const EXPORT_META = {
  type: "meta",
  message: "exportLogsMeta",
  userAgent: "jest",
  env: {},
  accountsIds: [],
};

function exportFile(entries: unknown[]): File {
  return new File([JSON.stringify(entries)], "logs.json", { type: "application/json" });
}

const DESKTOP_EXPORT = exportFile(asDesktopExport(desktopEthereumSignRejected));
const DESKTOP_EXPORT_WITH_DEVICE = exportFile([
  ...asDesktopExport(desktopEthereumSignRejected),
  DEVICE_LOG,
  EXPORT_META,
]);

async function uploadAndOpenApdus(file: File) {
  const user = userEvent.setup();
  render(<LogsViewer />);
  await user.upload(screen.getByLabelText("Load Logs"), file);
  await user.click(await screen.findByRole("radio", { name: "APDUs" }));
  return user;
}

async function explainFirstRow(user: ReturnType<typeof userEvent.setup>) {
  const [first] = screen.getAllByTestId("apdu-row");
  await user.click(within(first).getByRole("checkbox"));
  await user.click(screen.getByRole("button", { name: "Explain this exchange" }));
  return screen.findByLabelText("User turn");
}

describe("LogsViewer APDUs tab", () => {
  expectSilentConsole();

  it("should translate the exchanges when the APDUs tab is opened", async () => {
    await uploadAndOpenApdus(DESKTOP_EXPORT);
    expect(screen.getByRole("heading", { name: /^APDUs \(\d+\)$/ })).toBeVisible();
    const rows = screen.getAllByTestId("apdu-row");
    expect(rows.length).toBeGreaterThan(0);
    expect(within(rows[0]).getByText(/ → /)).toBeVisible();
  });

  it("should show the device and the file lines of each row", async () => {
    const entries = [...asDesktopExport(desktopEthereumSignRejected), DEVICE_LOG, EXPORT_META];
    const pretty = new File([JSON.stringify(entries, null, 2)], "logs.json", {
      type: "application/json",
    });
    await uploadAndOpenApdus(pretty);
    expect(screen.getByTestId("apdu-device")).toHaveTextContent("Device: stax · 1.8.0");
    const [first] = screen.getAllByTestId("apdu-row-meta");
    expect(first.textContent).toMatch(/Lines \d+–\d+/);
  });

  it("should select every row with Select all", async () => {
    const user = await uploadAndOpenApdus(DESKTOP_EXPORT);
    await user.click(screen.getByRole("button", { name: "Select all" }));
    screen
      .getAllByTestId("apdu-row")
      .forEach(row => expect(within(row).getByRole("checkbox")).toBeChecked());
  });

  it("should show the raw hex lines and their download when Raw is chosen", async () => {
    const user = await uploadAndOpenApdus(DESKTOP_EXPORT);
    await user.click(screen.getByRole("radio", { name: "Raw" }));
    expect(screen.getByText(/=> b001000000/)).toBeVisible();
    const download = screen.getByRole("link", { name: "Download apdus" });
    expect(download).toHaveAttribute("download", "apdus");
    expect(download.getAttribute("href")).toMatch(/^data:text\/plain;base64,/);
    expect(screen.queryAllByTestId("apdu-row")).toHaveLength(0);
  });

  describe("Explain this exchange", () => {
    withNodeWebCrypto();

    it("should preview the selected exchange with the device model of the export", async () => {
      const user = await uploadAndOpenApdus(DESKTOP_EXPORT_WITH_DEVICE);
      const userTurn = await explainFirstRow(user);
      expect(userTurn.textContent).toContain('"device": "stax"');
    });

    it("should abort the request and wipe the selection and the key when another file is loaded", async () => {
      const requests: ClaudeTextRequest[] = [];
      const streamClaudeText = jest
        .spyOn(aiClaude, "streamClaudeText")
        .mockImplementation((request: ClaudeTextRequest) => {
          requests.push(request);
          return new Promise<ClaudeTextResult>(() => undefined);
        });
      const user = await uploadAndOpenApdus(DESKTOP_EXPORT);
      await explainFirstRow(user);
      await user.type(screen.getByLabelText("Anthropic API key"), KEY);
      await user.click(screen.getByRole("button", { name: "Send to Claude" }));
      expect(requests).toHaveLength(1);
      expect(requests[0].signal?.aborted).toBe(false);
      expect(screen.getByRole("heading", { name: "Explain with Claude" })).toBeVisible();

      await user.upload(screen.getByLabelText("Load Logs"), DESKTOP_EXPORT);
      await waitFor(() => expect(requests[0].signal?.aborted).toBe(true));
      expect(screen.queryByRole("heading", { name: "Explain with Claude" })).toBeNull();

      await user.click(screen.getByRole("radio", { name: "APDUs" }));
      screen
        .getAllByTestId("apdu-row")
        .forEach(row => expect(within(row).getByRole("checkbox")).not.toBeChecked());
      await explainFirstRow(user);
      expect(screen.getByLabelText("Anthropic API key")).toHaveValue("");
      expect(screen.queryByText("sk-ant-ap…")).toBeNull();
      streamClaudeText.mockRestore();
    });
  });
});
