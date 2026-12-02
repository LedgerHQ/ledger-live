import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApduGroupRow, type ApduGroupRowProps } from "./ApduGroupRow";
import type { ApduRowDetail, ApduRowModel } from "./useApdusTabViewModel";

jest.mock("@ledgerhq/lumen-ui-react", () => jest.requireActual("./fixtures/lumenMock").lumenMock);
jest.mock(
  "@ledgerhq/lumen-ui-react/symbols",
  () => jest.requireActual("./fixtures/lumenMock").lumenSymbolsMock,
);

const FULL_DETAIL: ApduRowDetail = {
  id: "x3",
  request: "e004800002ddee",
  response: "6985",
  statusWord: "6985",
  originLabel: "Source code (installed kits / hw-app sources)",
  candidates: ["Ethereum: signTransaction", "Solana: signTransaction"],
  logHint: "provideTrustedName",
  statusDetails: [
    { message: "Rejected by the user", sources: ["EthAppCommandError", "hw-transport"] },
    { message: "Unlabelled message", sources: [] },
  ],
  kitResult: { status: "ERROR", tag: "EthAppCommandError", errorCode: "6985" },
  chunkLabel: "Chunk 3/3",
  location: "Entries #20, #21 · Lines 340–352",
};

const BARE_DETAIL: ApduRowDetail = {
  id: "x4",
  originLabel: "Unknown",
  candidates: [],
  statusDetails: [],
  location: "Entry #22",
};

const ROW: ApduRowModel = {
  id: "g:x1",
  time: "09:30:00.160",
  appLabel: "Ethereum",
  tone: "error",
  title: "signTransaction (3 chunks) → Rejected on device (6985)",
  sentence: "Ethereum · signTransaction (3 chunks) → Rejected on device (6985)",
  outcome: "rejected",
  action: "Sign transaction",
  verdict: "The user refused it on the device.",
  meta: ["Entries #20–#22", "Lines 340–360", "App Ethereum 1.13.0", "OS 1.1.0"],
  expanded: false,
  details: [FULL_DETAIL, BARE_DETAIL],
};

function renderRow(overrides: Partial<ApduGroupRowProps> = {}) {
  const props: ApduGroupRowProps = {
    row: ROW,
    inspectorTheme: "chromeLight",
    onToggle: jest.fn(),
    ...overrides,
  };
  return { ...render(<ApduGroupRow {...props} />), props };
}

describe("ApduGroupRow", () => {
  it("should show the time, app label, title and metadata when collapsed", () => {
    renderRow();
    const row = screen.getByTestId("apdu-row");
    expect(within(row).getByText("09:30:00.160")).toBeVisible();
    expect(within(row).getByText("Ethereum")).toBeVisible();
    expect(within(row).getByText(ROW.title)).toBeVisible();
    expect(within(row).queryByText(ROW.sentence)).not.toBeInTheDocument();
    expect(within(row).queryByText("Rejected")).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId("apdu-row-meta"))
        .getAllByText(/./)
        .map(item => item.textContent),
    ).toEqual(ROW.meta);
    expect(screen.queryByTestId("apdu-exchange-details")).not.toBeInTheDocument();
  });

  it("should hide the time when the row has none", () => {
    renderRow({ row: { ...ROW, time: undefined } });
    expect(screen.queryByText("09:30:00.160")).not.toBeInTheDocument();
  });

  it("should ask to toggle the row when the details button is pressed", async () => {
    const user = userEvent.setup();
    const { props } = renderRow();
    const button = screen.getByRole("button", { name: "Show details" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);
    expect(props.onToggle).toHaveBeenCalledWith("g:x1");
  });

  it("should ask to toggle the row once when its header is clicked", async () => {
    const user = userEvent.setup();
    const { props } = renderRow();
    await user.click(screen.getByText(ROW.title));
    expect(props.onToggle).toHaveBeenCalledTimes(1);
    expect(props.onToggle).toHaveBeenCalledWith("g:x1");
  });

  it("should ask to toggle the row when any part of it is clicked", async () => {
    const user = userEvent.setup();
    const { props } = renderRow();
    await user.click(screen.getByTestId("apdu-row-verdict"));
    await user.click(screen.getByTestId("apdu-row-meta"));
    expect(props.onToggle).toHaveBeenCalledTimes(2);
  });

  it("should not toggle the row when its details are clicked", async () => {
    const user = userEvent.setup();
    const { props } = renderRow({ row: { ...ROW, expanded: true } });
    await user.click(screen.getByText("=> e004800002ddee"));
    expect(props.onToggle).not.toHaveBeenCalled();
  });

  it("should show every exchange detail when expanded", () => {
    renderRow({ row: { ...ROW, expanded: true } });
    expect(screen.getByRole("button", { name: "Hide details" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    const [full, bare] = screen.getAllByTestId("apdu-exchange-details");
    expect(within(full).getByTestId("apdu-result")).toHaveTextContent(
      "Status 6985 (Rejected by the user from EthAppCommandError, hw-transport; Unlabelled message)",
    );
    const technical = within(full).getByTestId("apdu-technical");
    expect(technical).toHaveProperty("open", false);
    expect(within(technical).getByText("=> e004800002ddee").parentElement).toHaveClass("flex-col");
    expect(within(technical).getByText("Technical details")).toBeVisible();
    expect(within(full).getByText("=> e004800002ddee")).toBeInTheDocument();
    expect(within(full).getByText("<= 6985")).toBeInTheDocument();
    expect(
      within(full).getByText("Origin: Source code (installed kits / hw-app sources)"),
    ).toBeInTheDocument();
    expect(
      within(full).getByText("Candidates: Ethereum: signTransaction, Solana: signTransaction"),
    ).toBeInTheDocument();
    expect(within(full).getByText("Log said: provideTrustedName")).toBeInTheDocument();
    expect(within(full).getByText("Chunk 3/3")).toBeInTheDocument();
    expect(within(full).getByText("Entries #20, #21 · Lines 340–352")).toBeInTheDocument();
    expect(within(full).getByRole("tree")).toBeInTheDocument();
    expect(within(bare).queryByTestId("apdu-result")).not.toBeInTheDocument();
    expect(within(bare).getByText("Origin: Unknown")).toBeInTheDocument();
    expect(within(bare).getByText("Entry #22")).toBeInTheDocument();
    expect(
      within(bare).queryByText(/^=>|^<=|^Candidates|^Log said|^Chunk/),
    ).not.toBeInTheDocument();
    expect(within(bare).queryByRole("tree")).not.toBeInTheDocument();
  });

  it("should show a result without status word when only a message exists", () => {
    const detail: ApduRowDetail = {
      ...BARE_DETAIL,
      statusDetails: [{ message: "SendApduTimeoutError", sources: [] }],
    };
    renderRow({ row: { ...ROW, expanded: true, details: [detail] } });
    expect(screen.getByTestId("apdu-result")).toHaveTextContent("SendApduTimeoutError");
    expect(screen.getByTestId("apdu-result")).not.toHaveTextContent("(");
    expect(screen.queryByText(/^Status/)).not.toBeInTheDocument();
  });

  it("should show the status word alone when it has no message", () => {
    const detail: ApduRowDetail = { ...BARE_DETAIL, statusWord: "9000" };
    renderRow({ row: { ...ROW, expanded: true, details: [detail] } });
    expect(screen.getByTestId("apdu-result")).toHaveTextContent(/^Status 9000$/);
  });

  it("should show the action and the verdict without expanding the row", () => {
    renderRow();
    expect(screen.getByTestId("apdu-row-verdict")).toHaveTextContent(`${ROW.action}${ROW.verdict}`);
  });

  it("should not offer selection when no selection handler is given", () => {
    renderRow();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("should toggle the selection when the checkbox is clicked", async () => {
    const user = userEvent.setup();
    const onToggleSelected = jest.fn();
    const { props } = renderRow({ onToggleSelected });
    const checkbox = screen.getByRole("checkbox", { name: `Select ${ROW.sentence}` });
    expect(checkbox).not.toBeChecked();
    await user.click(checkbox);
    expect(onToggleSelected).toHaveBeenCalledWith("g:x1");
    expect(props.onToggle).not.toHaveBeenCalled();
  });

  it("should check the checkbox when the row is selected", () => {
    renderRow({ onToggleSelected: jest.fn(), selected: true });
    expect(screen.getByRole("checkbox")).toBeChecked();
  });
});
