import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectSilentConsole } from "../fixtures/consoleSpies";
import type { AnswerModel, ApiKeyModel, ExplainPreview } from "./useExplainViewModel";
import { ExplainDialogView, type ExplainDialogViewProps } from "./ExplainDialogView";

jest.mock("@ledgerhq/lumen-ui-react", () => jest.requireActual("../fixtures/lumenMock").lumenMock);

const USER_TURN =
  '<selection>\n{\n "device": "stax"\n}\n</selection>\nExplain the selected exchanges.';

const READY: ExplainPreview = {
  status: "ready",
  userTurn: USER_TURN,
  systemPrompt: "Instructions part",
  appReference: "App tables part",
  edited: false,
  check: { status: "passed" },
  facts: [
    { label: "Model", value: "claude-opus-5-5" },
    { label: "Server-side fallbacks", value: "on" },
  ],
  notes: ["1 exchange had no tracked app: lengths only", "1 command blocked: Contacts"],
};

const API_KEY: ApiKeyModel = {
  snapshot: { hasKey: false, masked: null, remembered: false, expiresAt: null },
  scope: "(memory, this page)",
  remember: false,
  onRememberChange: jest.fn(),
  error: null,
  fieldGeneration: 0,
  onTypedChange: jest.fn(),
  onClearKey: jest.fn(),
};

const ANSWER: AnswerModel = {
  waiting: false,
  text: "Summary of the exchanges",
  showRealValues: false,
  canShowRealValues: true,
  onShowRealValuesChange: jest.fn(),
  linksRemoved: false,
  mentionsSecrets: false,
  notice: null,
  served: [],
  canRetry: false,
  onRetry: jest.fn(),
  canCopy: true,
  onCopyAnswer: jest.fn(),
  copyStatus: null,
};

function propsWith(overrides: Partial<ExplainDialogViewProps> = {}): ExplainDialogViewProps {
  return {
    open: true,
    onClose: jest.fn(),
    onOpenChange: jest.fn(),
    preview: READY,
    onEditPrompt: jest.fn(),
    onResetPrompt: jest.fn(),
    apiKey: API_KEY,
    answer: null,
    canCopyPrompt: true,
    onCopyPrompt: jest.fn(),
    promptCopyStatus: null,
    canSend: false,
    streaming: false,
    onSend: jest.fn(),
    onStop: jest.fn(),
    ...overrides,
  };
}

function renderDialog(overrides: Partial<ExplainDialogViewProps> = {}) {
  const props = propsWith(overrides);
  return { ...render(<ExplainDialogView {...props} />), props };
}

describe("ExplainDialogView", () => {
  expectSilentConsole();

  it("should render nothing when closed", () => {
    renderDialog({ open: false });
    expect(screen.queryByRole("heading", { name: "Explain with Claude" })).toBeNull();
  });

  it("should show the title, the description and a close button", async () => {
    const user = userEvent.setup();
    const { props } = renderDialog();
    expect(screen.getByRole("heading", { name: "Explain with Claude" })).toBeVisible();
    expect(screen.getByText("Review exactly what will leave your browser")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("should show the local redaction in progress with Copy and Send disabled", () => {
    renderDialog({ preview: { status: "preparing" }, canCopyPrompt: false });
    expect(screen.getByRole("status")).toHaveTextContent("Redacting locally…");
    expect(screen.getByRole("button", { name: "Copy redacted prompt" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Send to Claude" })).toBeDisabled();
  });

  it("should show the three prompt parts as editable fields on the left", () => {
    renderDialog();
    const prompt = screen.getByRole("region", { name: "What will be sent to Anthropic" });
    expect(
      within(prompt).getByRole("heading", { name: "What will be sent to Anthropic" }),
    ).toBeVisible();
    expect(within(prompt).getByLabelText("User turn")).toHaveValue(USER_TURN);
    expect(within(prompt).getByLabelText("System prompt")).toHaveValue("Instructions part");
    expect(within(prompt).getByLabelText("App reference tables")).toHaveValue("App tables part");
    expect(within(prompt).queryByText("Leak scan passed")).toBeNull();
  });

  it("should show the configuration, the leak scan and the notes on the right", () => {
    renderDialog();
    const configuration = screen.getByRole("region", { name: "Configuration" });
    expect(within(configuration).getByRole("heading", { name: "Configuration" })).toBeVisible();
    expect(
      within(configuration).getByText("Nothing is sent until you press Send to Claude."),
    ).toBeVisible();
    const facts = within(configuration).getByLabelText("Request facts");
    expect(within(facts).getByText("claude-opus-5-5")).toBeVisible();
    expect(within(facts).getByText("Server-side fallbacks")).toBeVisible();
    expect(within(configuration).getByText("Leak scan passed")).toBeVisible();
    expect(
      within(configuration).getByText("1 exchange had no tracked app: lengths only"),
    ).toBeVisible();
    expect(within(configuration).getByText("1 command blocked: Contacts")).toBeVisible();
    expect(screen.getByLabelText("Anthropic API key")).toBeVisible();
    expect(screen.getByRole("button", { name: "Send to Claude" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy redacted prompt" })).toBeVisible();
  });

  it("should tell the view model which part changed when a field is edited", async () => {
    const user = userEvent.setup();
    const { props } = renderDialog();
    await user.type(screen.getByLabelText("System prompt"), "!");
    expect(props.onEditPrompt).toHaveBeenCalledWith("systemPrompt", "Instructions part!");
    await user.type(screen.getByLabelText("User turn"), "?");
    expect(props.onEditPrompt).toHaveBeenLastCalledWith("userTurn", `${USER_TURN}?`);
    await user.type(screen.getByLabelText("App reference tables"), "#");
    expect(props.onEditPrompt).toHaveBeenLastCalledWith("appReference", "App tables part#");
  });

  it("should keep Reset disabled until the prompt was edited, then reset it", async () => {
    const user = userEvent.setup();
    const { props } = renderDialog();
    expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();
    expect(props.onResetPrompt).not.toHaveBeenCalled();
    cleanup();
    const edited = renderDialog({ preview: { ...READY, edited: true } });
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(edited.props.onResetPrompt).toHaveBeenCalledTimes(1);
  });

  it("should keep Reset disabled while no prompt is shown", () => {
    renderDialog({ preview: { status: "preparing" } });
    expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();
  });

  it("should show why an edited prompt is blocked, with its hits", () => {
    renderDialog({
      preview: {
        ...READY,
        edited: true,
        check: {
          status: "blocked",
          message: "Not sent: the leak scan found a value that may be sensitive",
          hits: [{ rule: "R1", where: "copyText", excerpt: "e004...(64)" }],
          help: "Remove the flagged value from your edit, or press Reset.",
        },
      },
      canSend: false,
    });
    expect(screen.queryByText("Leak scan passed")).toBeNull();
    expect(
      screen.getByText("Not sent: the leak scan found a value that may be sensitive"),
    ).toBeVisible();
    expect(
      screen.getByText("Remove the flagged value from your edit, or press Reset."),
    ).toBeVisible();
    expect(
      within(screen.getByRole("list", { name: "Leak scan hits" }))
        .getAllByRole("listitem")
        .map(item => item.textContent),
    ).toEqual(["R1 in copyText: e004...(64)"]);
    expect(screen.getByLabelText("User turn")).toBeVisible();
  });

  it("should leave out the app reference tables when there are none", () => {
    renderDialog({ preview: { ...READY, appReference: null } });
    expect(screen.queryByLabelText("App reference tables")).toBeNull();
  });

  it("should show the blocked reason, the leak scan hits and the bug report help", () => {
    renderDialog({
      preview: {
        status: "blocked",
        message: "Not sent: the leak scan found a value that may be sensitive",
        hits: [
          { rule: "R1", where: "copyText", excerpt: "e004...(64)" },
          { rule: "R16", where: "copyText", excerpt: "(api key)" },
        ],
        help: "This is a redaction bug. Report the rule name, never the value.",
      },
      canCopyPrompt: false,
    });
    expect(
      screen.getByText("Not sent: the leak scan found a value that may be sensitive"),
    ).toBeVisible();
    expect(
      screen.getByText("This is a redaction bug. Report the rule name, never the value."),
    ).toBeVisible();
    const hits = screen.getByRole("list", { name: "Leak scan hits" });
    expect(
      within(hits)
        .getAllByRole("listitem")
        .map(item => item.textContent),
    ).toEqual(["R1 in copyText: e004...(64)", "R16 in copyText: (api key)"]);
    expect(screen.queryByLabelText("User turn")).toBeNull();
    expect(screen.getByRole("button", { name: "Copy redacted prompt" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Send to Claude" })).toBeDisabled();
  });

  it("should show a blocked reason without hits or help", () => {
    renderDialog({
      preview: {
        status: "blocked",
        message: "Not sent: the redaction failed",
        hits: [],
        help: null,
      },
    });
    expect(screen.getByText("Not sent: the redaction failed")).toBeVisible();
    expect(screen.queryByRole("list", { name: "Leak scan hits" })).toBeNull();
  });

  it("should copy the redacted prompt and show the copy status", async () => {
    const user = userEvent.setup();
    const { props } = renderDialog({
      promptCopyStatus: "Copied. Paste it into a Claude workspace your organization approves.",
    });
    await user.click(screen.getByRole("button", { name: "Copy redacted prompt" }));
    expect(props.onCopyPrompt).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Copied. Paste it into a Claude workspace your organization approves.",
    );
  });

  it("should keep Send disabled without a key", () => {
    renderDialog({ canSend: false });
    expect(screen.getByRole("button", { name: "Send to Claude" })).toBeDisabled();
    expect(screen.getByLabelText("Anthropic API key")).toBeVisible();
  });

  it("should send when Send to Claude is pressed", async () => {
    const user = userEvent.setup();
    const { props } = renderDialog({
      canSend: true,
      apiKey: {
        ...API_KEY,
        snapshot: { hasKey: true, masked: "sk-ant-ap…", remembered: false, expiresAt: null },
      },
    });
    expect(screen.getByText("sk-ant-ap…")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Send to Claude" }));
    expect(props.onSend).toHaveBeenCalledTimes(1);
  });

  it("should hand the typed key to Send", async () => {
    const user = userEvent.setup();
    const { props } = renderDialog({ canSend: true });
    await user.type(screen.getByLabelText("Anthropic API key"), "sk-ant-typed");
    await user.click(screen.getByRole("button", { name: "Send to Claude" }));
    expect(props.onSend).toHaveBeenCalledWith("sk-ant-typed");
  });

  it("should offer Stop instead of Send while streaming", async () => {
    const user = userEvent.setup();
    const { props } = renderDialog({
      streaming: true,
      answer: { ...ANSWER, waiting: true, text: "" },
    });
    expect(screen.queryByRole("button", { name: "Send to Claude" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(props.onStop).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Claude is analysing")).toBeVisible();
  });

  it("should show the answer under the preview", () => {
    renderDialog({ answer: ANSWER });
    expect(
      within(screen.getByRole("region", { name: "Claude's answer" })).getByText(
        "Summary of the exchanges",
      ),
    ).toBeVisible();
  });

  it("should keep the typed key in the field until the field generation changes", async () => {
    const user = userEvent.setup();
    const props = propsWith();
    const { rerender } = render(<ExplainDialogView {...props} />);
    const typed = screen.getByLabelText("Anthropic API key");
    await user.type(typed, "sk-ant-typed");
    rerender(<ExplainDialogView {...props} />);
    expect(screen.getByLabelText("Anthropic API key")).toBe(typed);
    expect(typed).toHaveValue("sk-ant-typed");
    rerender(<ExplainDialogView {...props} apiKey={{ ...API_KEY, fieldGeneration: 1 }} />);
    const remounted = screen.getByLabelText("Anthropic API key");
    expect(remounted).not.toBe(typed);
    expect(typed).not.toBeInTheDocument();
    expect(remounted).toHaveValue("");
  });
});
