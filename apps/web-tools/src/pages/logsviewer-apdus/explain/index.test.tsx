import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as aiClaude from "@shared/ai-claude";
import type { ClaudeTextRequest, ClaudeTextResult } from "@shared/ai-claude";
import { decodeApduLogs } from "../decode";
import { expectSilentConsole } from "../fixtures/consoleSpies";
import { asDesktopExport } from "../fixtures/logBuilders";
import { DECODE_DEPS_FIXTURE, REGISTRY_FIXTURE } from "../fixtures/registryFixture";
import { desktopEthereumSignRejected } from "../fixtures/scenarios";
import { withNodeWebCrypto } from "../fixtures/webCrypto";
import type { ExchangeGroup } from "../types";
import { API_KEY_STORAGE_KEY, createApiKeyVault, type ApiKeyVault } from "./apiKeyVault";
import { ExplainSelection, type ExplainSelectionProps } from "./index";

jest.mock("@ledgerhq/lumen-ui-react", () => jest.requireActual("../fixtures/lumenMock").lumenMock);
jest.mock("@shared/ai-claude", () => ({
  __esModule: true,
  ...jest.requireActual("@shared/ai-claude"),
}));

const KEY = `sk-ant-api03-${"k".repeat(40)}`;
const { groups: GROUPS } = decodeApduLogs(
  asDesktopExport(desktopEthereumSignRejected),
  DECODE_DEPS_FIXTURE,
);
const PINGER: readonly ExchangeGroup[] = [GROUPS[0]];

const RESULT: ClaudeTextResult = {
  status: "complete",
  text: "Summary: the device answered.",
  model: "claude-opus-5-5",
  refusalCategory: null,
  requestId: "req_42",
  usage: { inputTokens: 100, outputTokens: 20, cacheReadTokens: 0, cacheWriteTokens: 50 },
};

function selectionProps(overrides: Partial<ExplainSelectionProps> = {}): ExplainSelectionProps {
  return {
    groups: PINGER,
    registry: REGISTRY_FIXTURE,
    deviceModelId: "stax",
    canSelectAll: true,
    onSelectAll: jest.fn(),
    onClearSelection: jest.fn(),
    ...overrides,
  };
}

function renderSelection(overrides: Partial<ExplainSelectionProps> = {}) {
  const props = selectionProps(overrides);
  return { ...render(<ExplainSelection {...props} />), props, user: userEvent.setup() };
}

async function openDialog(overrides: Partial<ExplainSelectionProps> = {}) {
  const rendered = renderSelection(overrides);
  await rendered.user.click(screen.getByRole("button", { name: "Explain this exchange" }));
  return rendered;
}

async function enterKey(user: ReturnType<typeof userEvent.setup>, key: string) {
  await user.type(screen.getByLabelText("Anthropic API key"), key);
}

describe("ExplainSelection", () => {
  expectSilentConsole();

  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("should invite a selection and disable its buttons when nothing is selected", () => {
    renderSelection({ groups: [] });
    expect(screen.getByText("Select exchanges to explain them with Claude")).toBeVisible();
    expect(screen.getByRole("button", { name: "Explain this exchange" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Clear" })).toBeDisabled();
  });

  it("should ask to select everything when Select all is clicked", async () => {
    const { props, user } = renderSelection();
    await user.click(screen.getByRole("button", { name: "Select all" }));
    expect(props.onSelectAll).toHaveBeenCalledTimes(1);
  });

  it("should disable select all when nothing is left to select", () => {
    renderSelection({ canSelectAll: false });
    expect(screen.getByRole("button", { name: "Select all" })).toBeDisabled();
  });

  it("should summarise the selection and clear it on request", async () => {
    const { props, user } = renderSelection({ groups: [GROUPS[1], GROUPS[4]] });
    expect(screen.getByText("2 items, 4 exchanges selected")).toBeVisible();
    expect(screen.getByRole("button", { name: "Explain 2 selected" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(props.onClearSelection).toHaveBeenCalledTimes(1);
  });

  describe("without Web Crypto", () => {
    it("should block with the unsupported reason and never call Claude", async () => {
      const streamClaudeText = jest.spyOn(aiClaude, "streamClaudeText");
      const { user } = await openDialog();
      expect(screen.getByRole("heading", { name: "Explain with Claude" })).toBeVisible();
      expect(
        await screen.findByText(
          "Not sent: this browser cannot redact the selection, because Web Crypto is only available on https or localhost",
        ),
      ).toBeVisible();
      await enterKey(user, KEY);
      expect(screen.getByRole("button", { name: "Copy redacted prompt" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Send to Claude" })).toBeDisabled();
      expect(streamClaudeText).not.toHaveBeenCalled();
      streamClaudeText.mockRestore();
    });
  });

  describe("with Web Crypto", () => {
    withNodeWebCrypto();

    it("should preview the redacted request with the device model", async () => {
      await openDialog();
      const userTurn = await screen.findByLabelText("User turn");
      expect(userTurn.textContent).toContain('"device": "stax"');
      expect(screen.getByText("Leak scan passed")).toBeVisible();
      expect(screen.getByRole("button", { name: "Send to Claude" })).toBeDisabled();
    });

    it("should copy the redacted prompt to the clipboard without a key", async () => {
      const { user } = await openDialog();
      await screen.findByLabelText("User turn");
      await user.click(screen.getByRole("button", { name: "Copy redacted prompt" }));
      expect(
        await screen.findByText(
          "Copied. Paste it into a Claude workspace your organization approves.",
        ),
      ).toBeVisible();
      await expect(navigator.clipboard.readText()).resolves.toMatch(/^<instructions>\n/);
    });

    it("should send the previewed request to Claude with the key and show the answer", async () => {
      const streamClaudeText = jest
        .spyOn(aiClaude, "streamClaudeText")
        .mockImplementation(async (request: ClaudeTextRequest) => {
          request.onText(RESULT.text);
          return RESULT;
        });
      const { user } = await openDialog();
      const userTurn = await screen.findByLabelText("User turn");
      await enterKey(user, KEY);
      await user.click(screen.getByRole("button", { name: "Send to Claude" }));
      const answer = await screen.findByRole("region", { name: "Claude's answer" });
      expect(within(answer).getByText(RESULT.text)).toBeVisible();
      expect(within(answer).getByText("req_42")).toBeVisible();
      expect(streamClaudeText).toHaveBeenCalledTimes(1);
      const [request] = streamClaudeText.mock.calls[0];
      expect(request.apiKey).toBe(KEY);
      expect(request.prompt).toBe(userTurn.textContent);
      expect(document.body.textContent).not.toContain(KEY);
      streamClaudeText.mockRestore();
    });

    function pendingStream() {
      return jest
        .spyOn(aiClaude, "streamClaudeText")
        .mockImplementation(() => new Promise<ClaudeTextResult>(() => undefined));
    }

    async function sendTypedKey(user: ReturnType<typeof userEvent.setup>, key: string) {
      await screen.findByLabelText("User turn");
      await enterKey(user, key);
      await user.click(screen.getByRole("button", { name: "Send to Claude" }));
    }

    it("should keep a remembered key in session storage for the tab", async () => {
      const streamClaudeText = pendingStream();
      const { user } = await openDialog();
      await user.click(
        screen.getByRole("checkbox", { name: "Remember in this tab for 2 hours (sessionStorage)" }),
      );
      await sendTypedKey(user, KEY);
      expect(screen.getByText(/^\(this tab until \d{2}:\d{2}\)$/)).toBeVisible();
      expect(window.sessionStorage.getItem(API_KEY_STORAGE_KEY)).toContain(KEY);
      streamClaudeText.mockRestore();
    });

    it("should drop the in-memory key when unmounted", async () => {
      const streamClaudeText = pendingStream();
      const vaults: ApiKeyVault[] = [];
      const createVault = () => {
        const vault = createApiKeyVault({ storage: null });
        vaults.push(vault);
        return vault;
      };
      const { user, unmount } = await openDialog({ createVault });
      await sendTypedKey(user, KEY);
      expect(vaults).toHaveLength(1);
      expect(vaults[0].peekForSend()).toBe(KEY);
      unmount();
      expect(vaults[0].peekForSend()).toBeNull();
      streamClaudeText.mockRestore();
    });

    it("should keep the key in memory only when session storage is unavailable", async () => {
      const streamClaudeText = pendingStream();
      const sessionStorage = jest.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
        throw new Error("blocked");
      });
      const { user } = await openDialog();
      await user.click(
        screen.getByRole("checkbox", { name: "Remember in this tab for 2 hours (sessionStorage)" }),
      );
      await sendTypedKey(user, KEY);
      expect(screen.getByText("(memory, this page)")).toBeVisible();
      sessionStorage.mockRestore();
      streamClaudeText.mockRestore();
    });

    it("should clear the field, show the error and not send when the key is refused", async () => {
      const streamClaudeText = pendingStream();
      const { user } = await openDialog();
      const typed = screen.getByLabelText("Anthropic API key");
      await sendTypedKey(user, "sk-ant-short");
      const remounted = screen.getByLabelText("Anthropic API key");
      expect(remounted).not.toBe(typed);
      expect(remounted).toHaveValue("");
      expect(remounted).toHaveAccessibleDescription(
        "This is not an Anthropic API key: it starts with sk-ant- and has no spaces",
      );
      expect(streamClaudeText).not.toHaveBeenCalled();
      streamClaudeText.mockRestore();
    });
  });

  it("should show a remembered key after StrictMode replays its effects", async () => {
    window.sessionStorage.setItem(
      API_KEY_STORAGE_KEY,
      JSON.stringify({ key: KEY, expiresAt: Date.now() + 60_000 }),
    );
    render(
      <React.StrictMode>
        <ExplainSelection {...selectionProps()} />
      </React.StrictMode>,
    );
    await userEvent.setup().click(screen.getByRole("button", { name: "Explain this exchange" }));
    expect(await screen.findByText("sk-ant-ap…")).toBeVisible();
    expect(screen.queryByLabelText("Anthropic API key")).toBeNull();
  });

  it("should close the dialog and wipe the preview when closed", async () => {
    const { user } = await openDialog();
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("heading", { name: "Explain with Claude" })).toBeNull();
  });
});
