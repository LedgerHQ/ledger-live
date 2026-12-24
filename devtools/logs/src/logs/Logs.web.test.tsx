import { act, fireEvent, render, screen, within } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import { createFakeApp } from "../test/fakeApp";
import { desktopExport, mobileExport } from "../test/exports";
import { Logs } from "./Logs";

/** jsdom has no `File.text()`. */
const aFile = (content: string, name = "user-logs.txt") =>
  Object.assign(new File([content], name), { text: async () => content });

const importFile = (file: File) =>
  userEvent.upload(screen.getByLabelText(/^Import/, { selector: "input" }), file);

const rows = () => screen.getAllByTestId("logs-row");
const openTab = (name: RegExp) => userEvent.click(screen.getByRole("radio", { name }));

/** jsdom has no layout: give the scroll area a height, or no row is virtualized in. */
const mockLayout = () => {
  jest.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(800);
  jest.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(1200);
};

let saved: { name: string; content: Blob }[];

beforeEach(() => {
  mockLayout();
  saved = [];
  let content = new Blob();
  URL.createObjectURL = jest.fn((blob: Blob) => {
    content = blob;
    return "blob:test";
  });
  URL.revokeObjectURL = jest.fn();
  jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, content });
  });
});

afterEach(() => jest.restoreAllMocks());

describe("Logs: a user's exported file", () => {
  it("only asks for a file when there is no running app", () => {
    render(<Logs />);
    expect(screen.getByRole("heading", { name: "Read an exported logs file" })).toBeVisible();
    expect(screen.queryByTestId("logs-table")).not.toBeInTheDocument();
  });

  it("reads a desktop export and shows each analysis", async () => {
    render(<Logs />);
    await importFile(aFile(desktopExport));

    const header = await screen.findByTestId("logs-imported-header");
    expect(header).toHaveTextContent("Imported file");
    expect(header).toHaveTextContent("user-logs.txt");
    expect(rows()).toHaveLength(8);

    await openTab(/Accounts/);
    expect(screen.getByText("Ethereum")).toBeVisible();
    expect(screen.getByText("Unknown")).toBeVisible();

    await openTab(/Device/);
    expect(screen.getByText("LedgerLive/desktop-test")).toBeVisible();
    expect(screen.getByText("EXPERIMENTAL_EXPLORERS")).toBeVisible();

    await openTab(/Transactions/);
    expect(screen.getByText(/SEND 1 ETH/)).toBeVisible();

    await openTab(/Errors/);
    expect(screen.getByText("request failed")).toBeVisible();

    await openTab(/APDUs/);
    await userEvent.click(screen.getByRole("button", { name: "Download apdus" }));
    expect(saved.map(({ name }) => name)).toEqual(["apdus"]);
  });

  it("reads a mobile export", async () => {
    render(<Logs />);
    await importFile(aFile(mobileExport));
    await screen.findByTestId("logs-imported-header");

    expect(screen.queryByLabelText("Filter process")).not.toBeInTheDocument();
    await openTab(/Device/);
    expect(screen.getByText("1.2.0 available")).toBeVisible();
  });

  it("reads a file dropped anywhere on the tool", async () => {
    render(<Logs />);
    fireEvent.drop(screen.getByTestId("logs-tool"), {
      dataTransfer: { files: [aFile(desktopExport, "dropped.txt")] },
    });
    expect(await screen.findByText("dropped.txt")).toBeVisible();
  });

  it("filters the raw logs by column", async () => {
    render(<Logs />);
    await importFile(aFile(desktopExport));
    await screen.findByTestId("logs-imported-header");

    await userEvent.type(screen.getByLabelText("Filter type"), "APDU");
    expect(rows()).toHaveLength(2);

    await userEvent.type(screen.getByLabelText("Filter content"), "nothing like this");
    expect(screen.getByText("No logs matching the filter")).toBeVisible();
  });

  it("ignores the process filter for a file without processes", async () => {
    render(<Logs />);
    await importFile(aFile(desktopExport));
    await screen.findByTestId("logs-imported-header");
    await userEvent.type(screen.getByLabelText("Filter process"), "electron");
    expect(rows()).toHaveLength(2);

    await importFile(aFile(mobileExport, "mobile.txt"));
    await screen.findByText("mobile.txt");
    expect(screen.queryByLabelText("Filter process")).not.toBeInTheDocument();
    expect(rows()).toHaveLength(2);
  });

  it("says why a file cannot be read, and no longer shows the previous one", async () => {
    render(<Logs />);
    await importFile(aFile(desktopExport));
    await screen.findByTestId("logs-imported-header");
    await importFile(aFile("hello", "notes.txt"));

    expect(await screen.findByRole("alert")).toHaveTextContent('Could not parse "notes.txt"');
    expect(screen.queryByTestId("logs-imported-header")).not.toBeInTheDocument();
  });

  it("opens the explorer through the host and exports a watch only app.json", async () => {
    const onOpenUrl = jest.fn();
    render(<Logs onOpenUrl={onOpenUrl} />);
    await importFile(aFile(desktopExport));
    await screen.findByTestId("logs-imported-header");
    await openTab(/Accounts/);

    await userEvent.click(screen.getByRole("button", { name: "Open in block explorer" }));
    expect(onOpenUrl).toHaveBeenCalledWith(expect.stringContaining("dEaD"));

    await userEvent.click(screen.getByRole("button", { name: /Export app.json/ }));
    expect(saved.map(({ name }) => name)).toEqual(["app.json"]);
  });

  it("copies an address, and says so only once copied", async () => {
    render(<Logs />);
    await importFile(aFile(desktopExport));
    await screen.findByTestId("logs-imported-header");
    await openTab(/Accounts/);
    const [copyAddress] = screen.getAllByRole("button", { name: "Copy address / xpub" });

    const idleIcon = copyAddress.innerHTML;
    const writeText = jest.fn().mockRejectedValueOnce(new Error("denied"));
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await act(async () => fireEvent.click(copyAddress));
    expect(copyAddress.innerHTML).toBe(idleIcon);

    await act(async () => fireEvent.click(copyAddress));
    expect(writeText).toHaveBeenLastCalledWith("0x000000000000000000000000000000000000dEaD");
    expect(copyAddress.innerHTML).not.toBe(idleIcon);
  });
});

describe("Logs: the running app", () => {
  it("follows its logs", async () => {
    const app = createFakeApp([{ type: "a", message: "first" }]);
    render(<Logs live={app.live} />);
    expect(screen.getByTestId("logs-live-header")).toHaveTextContent("Logs of this app");
    expect(rows()).toHaveLength(1);

    act(() => app.write({ type: "a", message: "second" }));
    expect(await screen.findByText("second")).toBeVisible();
    expect(rows()[0]).toHaveTextContent("second");
  });

  it("keeps the shown logs and stops listening while paused", async () => {
    const app = createFakeApp([{ type: "a", message: "first" }]);
    render(<Logs live={app.live} />);

    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(app.isListenedTo()).toBe(false);
    act(() => app.write({ type: "a", message: "second" }));
    expect(rows()).toHaveLength(1);

    await userEvent.click(screen.getByRole("button", { name: "Resume" }));
    expect(rows()).toHaveLength(2);
  });

  it("never mixes its logs with those of an imported file", async () => {
    const app = createFakeApp([{ type: "a", message: "own log" }]);
    render(<Logs live={app.live} />);
    await importFile(aFile(desktopExport));

    const header = await screen.findByTestId("logs-imported-header");
    expect(screen.queryByTestId("logs-live-header")).not.toBeInTheDocument();
    expect(screen.queryByText("own log")).not.toBeInTheDocument();
    expect(app.isListenedTo()).toBe(false);

    await userEvent.click(within(header).getByRole("button", { name: "Back to live logs" }));
    expect(screen.getByText("own log")).toBeVisible();
    expect(app.isListenedTo()).toBe(true);
  });

  it("uses the app's own export, or saves the shown logs", async () => {
    const { live } = createFakeApp([{ type: "a", message: "one", amount: 10n }]);
    const onExport = jest.fn();
    const { rerender } = render(<Logs live={live} onExport={onExport} />);
    await userEvent.click(screen.getByRole("button", { name: "Export logs" }));
    expect(onExport).toHaveBeenCalled();
    expect(saved).toHaveLength(0);

    rerender(<Logs live={live} />);
    await userEvent.click(screen.getByRole("button", { name: "Export logs" }));
    expect(saved.map(({ name }) => name)).toEqual(["ledgerwallet-live-logs.txt"]);
  });

  it("says when no app answers", async () => {
    const app = createFakeApp();
    app.setStatus("waiting");
    render(<Logs live={app.live} />);
    expect(screen.getByText(/Waiting for the app/)).toBeVisible();
    act(() => app.setStatus("disconnected"));
    expect(await screen.findByText(/No app connected/)).toBeVisible();
  });
});
