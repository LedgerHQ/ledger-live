import { act, renderHook } from "@testing-library/react";
import {
  ClaudeClientError,
  type ClaudeErrorKind,
  type ClaudeTextRequest,
  type ClaudeTextResult,
} from "@shared/ai-claude";
import { decodeApduLogs } from "../decode";
import { expectSilentConsole } from "../fixtures/consoleSpies";
import { asDesktopExport } from "../fixtures/logBuilders";
import { DECODE_DEPS_FIXTURE, REGISTRY_FIXTURE } from "../fixtures/registryFixture";
import { desktopEthereumSignRejected } from "../fixtures/scenarios";
import { createApiKeyVault, type ApiKeyVault, type KeyStorage } from "./apiKeyVault";
import { buildCopyText } from "./prompt/copyText";
import type { PrepareBlocked, PrepareReady, PreparedRequest, SystemParts } from "./redaction/types";
import {
  useExplainViewModel,
  type ExplainPorts,
  type ExplainViewModelInput,
} from "./useExplainViewModel";

const KEY = `sk-ant-api03-${"k".repeat(40)}`;
const OTHER_KEY = `sk-ant-api03-${"z".repeat(40)}`;
const ADDRESS_PLACEHOLDER = "[Address#7QK2MZ4H:REDACTED bytes=20]";
const REAL_ADDRESS = "0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed";
const { groups: GROUPS } = decodeApduLogs(
  asDesktopExport(desktopEthereumSignRejected),
  DECODE_DEPS_FIXTURE,
);
const SELECTED = [GROUPS[1], GROUPS[4]];

function preparedRequest(system: SystemParts, prompt: string): PreparedRequest {
  return Object.freeze({
    system,
    prompt,
    copyText: buildCopyText(system, prompt),
    exchanges: 4,
    items: 2,
    omittedItems: 0,
    chars: system.join("").length + prompt.length,
  });
}

const rescanPasses: PrepareReady["rescan"] = () => ({ ok: true });

function ready(
  request: PreparedRequest,
  rescan: PrepareReady["rescan"] = rescanPasses,
): PrepareReady {
  return Object.freeze({
    status: "ready",
    request,
    rescan,
    rehydration: new Map([[ADDRESS_PLACEHOLDER, REAL_ADDRESS]]),
    notes: Object.freeze({
      lengthsOnly: 1,
      blocked: Object.freeze([{ reason: "Contacts", count: 1 }] as const),
      truncated: null,
    }),
  });
}

const SYSTEM: SystemParts = Object.freeze(["Instructions part", "App tables part"] as const);
const READY = ready(preparedRequest(SYSTEM, "<selection>\n{}\n</selection>\nExplain."));
const SINGLE_PART_READY = ready(
  preparedRequest(Object.freeze(["Instructions only"] as const), "<selection>\n[]\n</selection>"),
);
const KEY_IN_PROMPT = ready(preparedRequest(SYSTEM, `<selection>\n"${KEY}"\n</selection>`));
const LEAK_BLOCK: PrepareBlocked = Object.freeze({
  status: "blocked",
  reason: "leak-scan",
  hits: Object.freeze([{ rule: "R1", where: "copyText", excerpt: "e004...(64)" }] as const),
});
const UNSUPPORTED_BLOCK: PrepareBlocked = Object.freeze({
  status: "blocked",
  reason: "unsupported",
  hits: Object.freeze([]),
});

function result(overrides: Partial<ClaudeTextResult> = {}): ClaudeTextResult {
  return {
    status: "complete",
    text: "Summary",
    model: "claude-opus-5-5",
    refusalCategory: null,
    requestId: "req_1",
    usage: { inputTokens: 10, outputTokens: 5, cacheReadTokens: 2, cacheWriteTokens: 1 },
    ...overrides,
  };
}

type PendingStream = {
  request: ClaudeTextRequest;
  resolve: (value: ClaudeTextResult) => void;
  reject: (error: unknown) => void;
};

function controllableStream() {
  const pending: PendingStream[] = [];
  const streamText = jest.fn(
    (request: ClaudeTextRequest) =>
      new Promise<ClaudeTextResult>((resolve, reject) => {
        request.signal?.addEventListener("abort", () => reject(new ClaudeClientError("aborted")));
        pending.push({ request, resolve, reject });
      }),
  );
  return { streamText, last: () => pending[pending.length - 1] };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (error: unknown) => void = () => undefined;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

function memoryStorage(): KeyStorage {
  const values = new Map<string, string>();
  return {
    getItem: name => values.get(name) ?? null,
    setItem: (name, value) => values.set(name, value),
    removeItem: name => values.delete(name),
  };
}

let currentVault: ApiKeyVault = createApiKeyVault({ storage: null });

function storeKey(raw: string) {
  act(() => {
    currentVault.set(raw, false);
  });
}

function setup(
  overrides: Partial<ExplainPorts> = {},
  vault: ApiKeyVault = createApiKeyVault({ storage: null }),
) {
  const stream = controllableStream();
  const ports: ExplainPorts = {
    prepare: jest.fn().mockResolvedValue(READY),
    streamText: stream.streamText,
    writeClipboard: jest.fn().mockResolvedValue(true),
    ...overrides,
  };
  const initialProps: ExplainViewModelInput = {
    groups: SELECTED,
    registry: REGISTRY_FIXTURE,
    deviceModelId: "stax",
    vault,
    ports,
  };
  const hook = renderHook((props: ExplainViewModelInput) => useExplainViewModel(props), {
    initialProps,
  });
  currentVault = vault;
  return { ...hook, ports, vault, stream };
}

async function openReady(overrides: Partial<ExplainPorts> = {}, vault?: ApiKeyVault) {
  const rendered = setup(overrides, vault);
  await act(async () => rendered.result.current.onOpen());
  return rendered;
}

async function sendWithKey(overrides: Partial<ExplainPorts> = {}) {
  const rendered = await openReady(overrides);
  act(() => rendered.result.current.apiKey.onTypedChange(true));
  act(() => rendered.result.current.onSend(KEY));
  return rendered;
}

describe("useExplainViewModel", () => {
  expectSilentConsole();

  describe("opening", () => {
    it("should start closed with no answer and the selection summary", () => {
      const { result: view, ports } = setup();
      expect(view.current).toMatchObject({
        open: false,
        preview: { status: "preparing" },
        answer: null,
        canCopyPrompt: false,
        canSend: false,
        streaming: false,
        promptCopyStatus: null,
        selection: {
          summary: "2 items, 4 exchanges selected",
          explainLabel: "Explain 2 selected",
          canExplain: true,
        },
      });
      expect(ports.prepare).not.toHaveBeenCalled();
    });

    it("should prepare the selection with the device model and no key when opened", async () => {
      const { result: view, ports } = setup();
      act(() => view.current.onOpen());
      expect(view.current.open).toBe(true);
      expect(view.current.preview).toEqual({ status: "preparing" });
      expect(ports.prepare).toHaveBeenCalledWith({
        groups: SELECTED,
        registry: REGISTRY_FIXTURE,
        deviceModelId: "stax",
        apiKey: null,
      });
      await act(async () => undefined);
      expect(view.current.preview).toEqual({
        status: "ready",
        userTurn: READY.request.prompt,
        systemPrompt: "Instructions part",
        appReference: "App tables part",
        edited: false,
        check: { status: "passed" },
        facts: expect.arrayContaining([{ label: "Model", value: "claude-opus-5-5" }]),
        notes: ["1 exchange had no tracked app: lengths only", "1 command blocked: Contacts"],
      });
      expect(view.current.canCopyPrompt).toBe(true);
      expect(view.current.canSend).toBe(false);
    });

    it("should give the vault key to the leak scan when a key is set", async () => {
      const { result: view, ports } = setup();
      storeKey(KEY);
      await act(async () => view.current.onOpen());
      expect(ports.prepare).toHaveBeenCalledWith(expect.objectContaining({ apiKey: KEY }));
      expect(view.current.canSend).toBe(true);
    });

    it("should show no app reference when the request has a single system part", async () => {
      const { result: view } = await openReady({
        prepare: jest.fn().mockResolvedValue(SINGLE_PART_READY),
      });
      expect(view.current.preview).toMatchObject({
        status: "ready",
        systemPrompt: "Instructions only",
        appReference: null,
      });
    });

    it("should open and close through the dialog open state", async () => {
      const { result: view } = setup();
      await act(async () => view.current.onOpenChange(true));
      expect(view.current.open).toBe(true);
      act(() => view.current.onOpenChange(false));
      expect(view.current.open).toBe(false);
    });
  });

  describe("blocked preparation", () => {
    it("should show the reason, the hits and the bug report help when the leak scan blocks", async () => {
      const { result: view } = await openReady({
        prepare: jest.fn().mockResolvedValue(LEAK_BLOCK),
      });
      expect(view.current.preview).toEqual({
        status: "blocked",
        message: "Not sent: the leak scan found a value that may be sensitive",
        hits: LEAK_BLOCK.hits,
        help: "This is a redaction bug. Report the rule name, never the value.",
      });
      expect(view.current.canCopyPrompt).toBe(false);
      expect(view.current.canSend).toBe(false);
    });

    it("should show the reason without help when the browser cannot redact", async () => {
      const { result: view } = await openReady({
        prepare: jest.fn().mockResolvedValue(UNSUPPORTED_BLOCK),
      });
      expect(view.current.preview).toEqual({
        status: "blocked",
        message:
          "Not sent: this browser cannot redact the selection, because Web Crypto is only available on https or localhost",
        hits: [],
        help: null,
      });
    });

    it("should block with the internal reason when the preparation fails", async () => {
      const { result: view } = await openReady({
        prepare: jest.fn().mockRejectedValue(new Error("boom")),
      });
      expect(view.current.preview).toMatchObject({
        status: "blocked",
        message: "Not sent: the redaction failed",
      });
    });

    it("should neither send nor copy when the request is blocked", async () => {
      const {
        result: view,
        ports,
        stream,
      } = await openReady({
        prepare: jest.fn().mockResolvedValue(LEAK_BLOCK),
      });
      storeKey(KEY);
      act(() => view.current.onSend());
      await act(async () => view.current.onCopyPrompt());
      expect(stream.streamText).not.toHaveBeenCalled();
      expect(ports.writeClipboard).not.toHaveBeenCalled();
    });

    it("should ignore a preparation that ends after the dialog was closed", async () => {
      const late = deferred<PrepareReady>();
      const failing = deferred<PrepareReady>();
      const prepare = jest
        .fn()
        .mockReturnValueOnce(late.promise)
        .mockReturnValueOnce(failing.promise);
      const { result: view } = setup({ prepare });
      act(() => view.current.onOpen());
      act(() => view.current.onClose());
      act(() => view.current.onOpen());
      act(() => view.current.onClose());
      await act(async () => {
        late.resolve(READY);
        failing.reject(new Error("late"));
      });
      expect(view.current.open).toBe(false);
      expect(view.current.preview).toEqual({ status: "preparing" });
    });
  });

  describe("sending", () => {
    it("should not send without a key", async () => {
      const { result: view, stream } = await openReady();
      act(() => view.current.onSend());
      expect(stream.streamText).not.toHaveBeenCalled();
      expect(view.current.answer).toBeNull();
    });

    it("should send the previewed system parts and prompt by reference with the vault key", async () => {
      const { stream } = await sendWithKey();
      const { request } = stream.last();
      expect(request.system).toBe(READY.request.system);
      expect(request.prompt).toBe(READY.request.prompt);
      expect(request.apiKey).toBe(KEY);
      expect(request.effort).toBe("high");
      expect(request.signal).toBeInstanceOf(AbortSignal);
    });

    it("should wait for the first delta, then stream the text and finish with the served facts", async () => {
      const { result: view, stream } = await sendWithKey();
      expect(view.current.streaming).toBe(true);
      expect(view.current.canSend).toBe(false);
      expect(view.current.answer).toMatchObject({ waiting: true, text: "", canCopy: false });
      act(() => stream.last().request.onText("Summary: "));
      act(() => stream.last().request.onText("OK"));
      expect(view.current.answer).toMatchObject({ waiting: false, text: "Summary: OK" });
      await act(async () => stream.last().resolve(result()));
      expect(view.current.streaming).toBe(false);
      expect(view.current.answer).toMatchObject({
        text: "Summary: OK",
        notice: null,
        canRetry: false,
        canCopy: true,
        served: [
          { label: "Model", value: "claude-opus-5-5" },
          { label: "Usage", value: "10 input, 5 output, 2 cache read, 1 cache write tokens" },
          { label: "Request id", value: "req_1" },
        ],
      });
    });

    it("should insert a separator when a fallback model continues the answer", async () => {
      const { result: view, stream } = await sendWithKey();
      act(() => stream.last().request.onText("Part one"));
      act(() =>
        stream.last().request.onFallback?.({
          fromModel: "claude-opus-5-5",
          toModel: "claude-sonnet-5",
        }),
      );
      act(() => stream.last().request.onText("Part two"));
      expect(view.current.answer?.text).toBe("Part one\n(continued by claude-sonnet-5)\nPart two");
    });

    it("should clear the partial text and name the category when Claude refuses", async () => {
      const { result: view, stream } = await sendWithKey();
      act(() => stream.last().request.onText("Partial"));
      await act(async () =>
        stream.last().resolve(result({ status: "refused", text: "", refusalCategory: "cyber" })),
      );
      expect(view.current.answer).toMatchObject({
        text: "",
        canCopy: false,
        notice: { appearance: "warning", title: "Claude declined this request (cyber)" },
      });
    });

    it("should keep the text and warn when the answer hits the length limit", async () => {
      const { result: view, stream } = await sendWithKey();
      act(() => stream.last().request.onText("Long answer"));
      await act(async () => stream.last().resolve(result({ status: "truncated" })));
      expect(view.current.answer).toMatchObject({
        text: "Long answer",
        notice: { appearance: "warning", title: "The answer hit the length limit" },
      });
    });

    it("should abort the request and keep the partial text when Stop is pressed", async () => {
      const { result: view, stream } = await sendWithKey();
      act(() => stream.last().request.onText("Partial"));
      await act(async () => view.current.onStop());
      expect(stream.last().request.signal?.aborted).toBe(true);
      expect(view.current.streaming).toBe(false);
      expect(view.current.answer).toMatchObject({
        text: "Partial",
        notice: { appearance: "info", title: "Stopped" },
        canRetry: false,
      });
    });

    it("should do nothing when Stop is pressed with no request in flight", async () => {
      const { result: view } = await openReady();
      act(() => view.current.onStop());
      expect(view.current.answer).toBeNull();
    });

    it.each<[ClaudeErrorKind, string]>([
      [
        "unauthorized",
        "Anthropic refused this key. It may be invalid or revoked, or your organization has Zero Data Retention or the Compliance API enabled, which blocks API calls made directly from a browser (401 'CORS requests are not allowed for this Organization'). Use Copy redacted prompt instead.",
      ],
      [
        "network",
        "Could not reach api.anthropic.com. You may be offline, a proxy may block it, or the browser may have hidden a cross-origin refusal, for example for Zero Data Retention organizations. Use Copy redacted prompt instead.",
      ],
      ["rate-limited", "Anthropic is busy, try again in a minute"],
      ["overloaded", "Anthropic is busy, try again in a minute"],
      ["too-large", "Select fewer exchanges"],
      ["billing", "Check your Anthropic plan and spend limit"],
      ["timeout", "The request timed out"],
      ["invalid-request", "Could not build the request"],
      ["forbidden", "Anthropic returned an error (request req_7)"],
      ["not-found", "Anthropic returned an error (request req_7)"],
      ["bad-request", "Anthropic returned an error (request req_7)"],
      ["server", "Anthropic returned an error (request req_7)"],
      ["unknown", "Anthropic returned an error (request req_7)"],
    ])("should show the fixed text of a %s error and offer to try again", async (kind, title) => {
      const { result: view, stream } = await sendWithKey();
      await act(async () =>
        stream.last().reject(new ClaudeClientError(kind, { status: 400, requestId: "req_7" })),
      );
      expect(view.current.answer).toMatchObject({
        notice: { appearance: "error", title },
        canRetry: true,
      });
      expect(view.current.canSend).toBe(true);
    });

    it("should treat an error that is not a Claude client error as unknown", async () => {
      const { result: view, stream } = await sendWithKey();
      await act(async () => stream.last().reject(new Error("raw server text")));
      expect(view.current.answer?.notice).toEqual({
        appearance: "error",
        title: "Anthropic returned an error",
      });
      expect(JSON.stringify(view.current)).not.toContain("raw server text");
    });

    it("should resend the same frozen request when trying again", async () => {
      const { result: view, stream } = await sendWithKey();
      const first = stream.last().request;
      await act(async () => stream.last().reject(new ClaudeClientError("overloaded")));
      act(() => view.current.answer?.onRetry());
      expect(stream.streamText).toHaveBeenCalledTimes(2);
      expect(stream.last().request.system).toBe(first.system);
      expect(stream.last().request.prompt).toBe(first.prompt);
      expect(view.current.answer).toMatchObject({ waiting: true, notice: null });
    });

    it("should block sending when the prepared text contains the key", async () => {
      const { result: view, stream } = await openReady({
        prepare: jest.fn().mockResolvedValue(KEY_IN_PROMPT),
      });
      storeKey(KEY);
      act(() => view.current.onSend());
      expect(stream.streamText).not.toHaveBeenCalled();
      expect(view.current.preview).toEqual({
        status: "blocked",
        message: "Not sent: the leak scan found a value that may be sensitive",
        hits: [{ rule: "R16", where: "copyText", excerpt: "(api key)" }],
        help: "This is a redaction bug. Report the rule name, never the value.",
      });
      expect(JSON.stringify(view.current)).not.toContain(KEY);
    });
  });

  describe("editing the prompt", () => {
    function readyPreview(view: { current: ReturnType<typeof useExplainViewModel> }) {
      const { preview } = view.current;
      if (preview.status !== "ready") throw new Error("not ready");
      return preview;
    }

    it("should show an edited part, keep the other parts and mark the prompt as edited", async () => {
      const { result: view } = await openReady();
      act(() => view.current.onEditPrompt("systemPrompt", "My instructions"));
      expect(readyPreview(view)).toMatchObject({
        systemPrompt: "My instructions",
        appReference: "App tables part",
        userTurn: READY.request.prompt,
        edited: true,
        check: { status: "passed" },
      });
    });

    it("should update the size fact and the copied text when a part is edited", async () => {
      const { result: view, ports } = await openReady();
      act(() => view.current.onEditPrompt("userTurn", "<selection>\n{}\n</selection>\nShort."));
      act(() => view.current.onEditPrompt("appReference", "Tables"));
      await act(async () => view.current.onCopyPrompt());
      expect(ports.writeClipboard).toHaveBeenCalledWith(
        buildCopyText(["Instructions part", "Tables"], "<selection>\n{}\n</selection>\nShort."),
      );
      expect(readyPreview(view).facts).toContainEqual({
        label: "Size",
        value: expect.stringContaining("characters"),
      });
    });

    it("should consider the prompt unedited again when a part is typed back to its original", async () => {
      const { result: view } = await openReady();
      act(() => view.current.onEditPrompt("systemPrompt", "Changed"));
      act(() => view.current.onEditPrompt("systemPrompt", "Instructions part"));
      expect(readyPreview(view).edited).toBe(false);
    });

    it("should reset every edit when Reset is pressed", async () => {
      const { result: view } = await openReady();
      act(() => view.current.onEditPrompt("systemPrompt", "Changed"));
      act(() => view.current.onEditPrompt("userTurn", "Changed too"));
      act(() => view.current.onResetPrompt());
      expect(readyPreview(view)).toMatchObject({
        systemPrompt: "Instructions part",
        userTurn: READY.request.prompt,
        edited: false,
      });
    });

    it("should drop the edits when the dialog is closed and opened again", async () => {
      const { result: view } = await openReady();
      act(() => view.current.onEditPrompt("systemPrompt", "Changed"));
      act(() => view.current.onClose());
      await act(async () => view.current.onOpen());
      expect(readyPreview(view)).toMatchObject({
        systemPrompt: "Instructions part",
        edited: false,
      });
    });

    it("should ignore edits while nothing is ready", () => {
      const { result: view } = setup();
      act(() => view.current.onEditPrompt("systemPrompt", "Changed"));
      expect(view.current.preview).toEqual({ status: "preparing" });
    });

    it("should send the edited parts", async () => {
      const { result: view, stream } = await openReady();
      act(() => view.current.onEditPrompt("systemPrompt", "My instructions"));
      act(() => view.current.onEditPrompt("userTurn", "<selection>\n{}\n</selection>\nMine"));
      storeKey(KEY);
      act(() => view.current.onSend());
      expect(stream.last().request.system).toEqual(["My instructions", "App tables part"]);
      expect(stream.last().request.prompt).toBe("<selection>\n{}\n</selection>\nMine");
    });

    it("should scan the edited parts with the key and block sending when the scan finds a hit", async () => {
      const rescan = jest
        .fn<ReturnType<PrepareReady["rescan"]>, Parameters<PrepareReady["rescan"]>>()
        .mockReturnValue({
          ok: false,
          hits: [{ rule: "R1", where: "copyText", excerpt: "e004...(64)" }],
        });
      const {
        result: view,
        stream,
        ports,
      } = await openReady({
        prepare: jest.fn().mockResolvedValue(ready(READY.request, rescan)),
      });
      storeKey(KEY);
      act(() => view.current.onEditPrompt("userTurn", "e004800002"));
      expect(rescan).toHaveBeenLastCalledWith(
        { system: READY.request.system, prompt: "e004800002" },
        KEY,
      );
      expect(readyPreview(view).check).toEqual({
        status: "blocked",
        message: "Not sent: the leak scan found a value that may be sensitive",
        hits: [{ rule: "R1", where: "copyText", excerpt: "e004...(64)" }],
        help: "Remove the flagged value from your edit, or press Reset.",
      });
      expect(view.current.canSend).toBe(false);
      expect(view.current.canCopyPrompt).toBe(false);
      act(() => view.current.onSend());
      await act(async () => view.current.onCopyPrompt());
      expect(stream.streamText).not.toHaveBeenCalled();
      expect(ports.writeClipboard).not.toHaveBeenCalled();
    });

    it("should not scan an unedited prompt again", async () => {
      const rescan = jest.fn<ReturnType<PrepareReady["rescan"]>, []>();
      const { result: view } = await openReady({
        prepare: jest.fn().mockResolvedValue(ready(READY.request, rescan)),
      });
      expect(readyPreview(view).check).toEqual({ status: "passed" });
      expect(rescan).not.toHaveBeenCalled();
    });

    it("should block an edit that empties a part", async () => {
      const { result: view } = await openReady();
      act(() => view.current.onEditPrompt("systemPrompt", "  "));
      expect(readyPreview(view).check).toMatchObject({
        status: "blocked",
        message: "Not sent: a part of the prompt is empty",
        hits: [],
      });
      act(() => view.current.onEditPrompt("systemPrompt", "Instructions part"));
      act(() => view.current.onEditPrompt("appReference", ""));
      expect(readyPreview(view).check.status).toBe("blocked");
      expect(view.current.canSend).toBe(false);
    });

    it("should block an edit that makes the prompt too large", async () => {
      const { result: view } = await openReady();
      act(() => view.current.onEditPrompt("userTurn", "x".repeat(60_001)));
      expect(readyPreview(view).check).toMatchObject({
        status: "blocked",
        message: "Not sent: the edited prompt is too large, shorten it",
      });
    });

    it("should block the prompt when an edit contains the stored key", async () => {
      const { result: view, ports } = await openReady();
      storeKey(KEY);
      act(() => view.current.onEditPrompt("userTurn", `my key ${KEY}`));
      await act(async () => view.current.onCopyPrompt());
      expect(ports.writeClipboard).not.toHaveBeenCalled();
    });
  });

  describe("copying", () => {
    it("should copy the redacted prompt without a key and say so", async () => {
      const { result: view, ports } = await openReady();
      await act(async () => view.current.onCopyPrompt());
      expect(ports.writeClipboard).toHaveBeenCalledWith(READY.request.copyText);
      expect(view.current.promptCopyStatus).toBe(
        "Copied. Paste it into a Claude workspace your organization approves.",
      );
    });

    it("should say when the clipboard refused the prompt", async () => {
      const { result: view } = await openReady({
        writeClipboard: jest.fn().mockResolvedValue(false),
      });
      await act(async () => view.current.onCopyPrompt());
      expect(view.current.promptCopyStatus).toBe("Copy failed");
    });

    it("should block copying when the prepared text contains the key", async () => {
      const { result: view, ports } = await openReady({
        prepare: jest.fn().mockResolvedValue(KEY_IN_PROMPT),
      });
      storeKey(KEY);
      await act(async () => view.current.onCopyPrompt());
      expect(ports.writeClipboard).not.toHaveBeenCalled();
      expect(view.current.preview).toMatchObject({ status: "blocked", hits: [{ rule: "R16" }] });
    });

    it("should copy the prompt when the key is not in it", async () => {
      const { result: view, ports } = await openReady({
        prepare: jest.fn().mockResolvedValue(KEY_IN_PROMPT),
      });
      storeKey(OTHER_KEY);
      await act(async () => view.current.onCopyPrompt());
      expect(ports.writeClipboard).toHaveBeenCalledWith(KEY_IN_PROMPT.request.copyText);
    });

    it("should ignore clipboard results that arrive after the dialog was closed", async () => {
      const promptWrite = deferred<boolean>();
      const answerWrite = deferred<boolean>();
      const writeClipboard = jest
        .fn()
        .mockReturnValueOnce(promptWrite.promise)
        .mockReturnValueOnce(answerWrite.promise);
      const { result: view, stream } = await sendWithKey({ writeClipboard });
      act(() => stream.last().request.onText("Answer"));
      await act(async () => stream.last().resolve(result()));
      act(() => {
        view.current.onCopyPrompt();
        view.current.answer?.onCopyAnswer();
      });
      act(() => view.current.onClose());
      await act(async () => {
        promptWrite.resolve(true);
        answerWrite.resolve(true);
      });
      expect(view.current.promptCopyStatus).toBeNull();
      expect(view.current.answer).toBeNull();
    });

    it("should copy the guarded answer with its placeholders", async () => {
      const writeClipboard = jest.fn().mockResolvedValue(true);
      const { result: view, stream } = await sendWithKey({ writeClipboard });
      act(() => stream.last().request.onText(`Sent to ${ADDRESS_PLACEHOLDER}`));
      await act(async () => stream.last().resolve(result()));
      act(() => view.current.answer?.onShowRealValuesChange(true));
      await act(async () => view.current.answer?.onCopyAnswer());
      expect(writeClipboard).toHaveBeenLastCalledWith(`Sent to ${ADDRESS_PLACEHOLDER}`);
      expect(view.current.answer?.copyStatus).toBe("Answer copied");
    });

    it("should say when the clipboard refused the answer", async () => {
      const writeClipboard = jest.fn().mockResolvedValue(false);
      const { result: view, stream } = await sendWithKey({ writeClipboard });
      act(() => stream.last().request.onText("Answer"));
      await act(async () => stream.last().resolve(result()));
      await act(async () => view.current.answer?.onCopyAnswer());
      expect(view.current.answer?.copyStatus).toBe("Copy failed");
    });
  });

  describe("answer display", () => {
    it("should show real values only when asked", async () => {
      const { result: view, stream } = await sendWithKey();
      act(() => stream.last().request.onText(`Sent to ${ADDRESS_PLACEHOLDER}`));
      expect(view.current.answer).toMatchObject({
        text: `Sent to ${ADDRESS_PLACEHOLDER}`,
        showRealValues: false,
        canShowRealValues: true,
        linksRemoved: false,
      });
      act(() => view.current.answer?.onShowRealValuesChange(true));
      expect(view.current.answer).toMatchObject({
        text: `Sent to ${REAL_ADDRESS}`,
        showRealValues: true,
      });
    });

    it("should remove links and keep real values hidden when the answer contains a link", async () => {
      const { result: view, stream } = await sendWithKey();
      act(() => view.current.answer?.onShowRealValuesChange(true));
      act(() =>
        stream.last().request.onText(`Visit [docs](https://evil.example) ${ADDRESS_PLACEHOLDER}`),
      );
      expect(view.current.answer).toMatchObject({
        text: `Visit docs (link removed) ${ADDRESS_PLACEHOLDER}`,
        showRealValues: false,
        canShowRealValues: false,
        linksRemoved: true,
      });
    });

    it("should flag an answer that mentions a recovery phrase", async () => {
      const { result: view, stream } = await sendWithKey();
      act(() => stream.last().request.onText("Type your 24 words here"));
      expect(view.current.answer?.mentionsSecrets).toBe(true);
    });
  });

  describe("closing", () => {
    it("should abort the request and clear the answer and preview when closed", async () => {
      const { result: view, stream } = await sendWithKey();
      act(() => stream.last().request.onText("Partial"));
      act(() => view.current.onClose());
      expect(stream.last().request.signal?.aborted).toBe(true);
      act(() => stream.last().request.onText(" late"));
      await act(async () => undefined);
      expect(view.current).toMatchObject({
        open: false,
        answer: null,
        streaming: false,
        preview: { status: "preparing" },
      });
    });

    it("should ignore a result that arrives after the dialog was closed", async () => {
      const late = deferred<ClaudeTextResult>();
      const { result: view } = await sendWithKey({ streamText: jest.fn(() => late.promise) });
      act(() => view.current.onClose());
      await act(async () => late.resolve(result()));
      expect(view.current.answer).toBeNull();
    });

    it("should abort the request when unmounted", async () => {
      const { unmount, stream } = await sendWithKey();
      unmount();
      expect(stream.last().request.signal?.aborted).toBe(true);
    });

    it("should unmount cleanly when nothing was sent", () => {
      const { unmount, ports } = setup();
      unmount();
      expect(ports.prepare).not.toHaveBeenCalled();
    });
  });

  describe("API key", () => {
    it("should keep Send disabled until a key is typed or stored", async () => {
      const { result: view } = await openReady();
      expect(view.current.canSend).toBe(false);
      act(() => view.current.apiKey.onTypedChange(true));
      expect(view.current.canSend).toBe(true);
      act(() => view.current.apiKey.onTypedChange(false));
      expect(view.current.canSend).toBe(false);
    });

    it("should store the typed key when sending, show it masked and remount the field", async () => {
      const { result: view, stream } = await openReady();
      expect(view.current.apiKey).toMatchObject({
        snapshot: { hasKey: false, masked: null },
        error: null,
        fieldGeneration: 0,
        remember: false,
      });
      act(() => view.current.apiKey.onTypedChange(true));
      act(() => view.current.onSend(`  ${KEY}  `));
      expect(stream.last().request.apiKey).toBe(KEY);
      expect(view.current.apiKey).toMatchObject({
        snapshot: { hasKey: true, masked: "sk-ant-ap…", remembered: false },
        scope: "(memory, this page)",
        error: null,
        fieldGeneration: 1,
      });
      expect(view.current.canSend).toBe(false);
    });

    it("should refuse an admin key, a malformed key and an unreadable field without sending", async () => {
      const { result: view, stream } = await openReady();
      act(() => view.current.apiKey.onTypedChange(true));
      act(() => view.current.onSend(`sk-ant-admin01-${"a".repeat(40)}`));
      expect(view.current.apiKey).toMatchObject({
        snapshot: { hasKey: false },
        error: "Admin API keys are refused: use a regular API key with a spend limit",
        fieldGeneration: 1,
      });
      expect(view.current.canSend).toBe(false);
      act(() => view.current.onSend("not a key"));
      expect(view.current.apiKey).toMatchObject({
        error: "This is not an Anthropic API key: it starts with sk-ant- and has no spaces",
        fieldGeneration: 2,
      });
      act(() => view.current.onSend(undefined));
      expect(view.current.apiKey).toMatchObject({
        snapshot: { hasKey: false },
        error: "This is not an Anthropic API key: it starts with sk-ant- and has no spaces",
        fieldGeneration: 3,
      });
      expect(stream.streamText).not.toHaveBeenCalled();
    });

    it("should remember the key in the tab until it expires when asked", async () => {
      const storage = memoryStorage();
      const { result: view } = await openReady({}, createApiKeyVault({ storage }));
      act(() => view.current.apiKey.onRememberChange(true));
      act(() => view.current.apiKey.onTypedChange(true));
      act(() => view.current.onSend(KEY));
      expect(view.current.apiKey.remember).toBe(true);
      expect(view.current.apiKey.snapshot.remembered).toBe(true);
      expect(view.current.apiKey.scope).toMatch(/^\(this tab until \d{2}:\d{2}\)$/);
    });

    it("should not send a key typed into an edited prompt that the scan refuses", async () => {
      const rescan = jest
        .fn<ReturnType<PrepareReady["rescan"]>, Parameters<PrepareReady["rescan"]>>()
        .mockImplementation((_parts, apiKey) =>
          apiKey === null ? { ok: true } : { ok: false, hits: [] },
        );
      const { result: view, stream } = await openReady({
        prepare: jest.fn().mockResolvedValue(ready(READY.request, rescan)),
      });
      act(() => view.current.onEditPrompt("userTurn", "changed"));
      act(() => view.current.apiKey.onTypedChange(true));
      act(() => view.current.onSend(KEY));
      expect(stream.streamText).not.toHaveBeenCalled();
    });

    it("should not send when the vault hands back no key after storing one", async () => {
      const vault: ApiKeyVault = {
        ...createApiKeyVault({ storage: null }),
        set: () => ({ ok: true }),
        peekForSend: () => null,
      };
      const { result: view, stream } = await openReady({}, vault);
      act(() => view.current.apiKey.onTypedChange(true));
      act(() => view.current.onSend(KEY));
      expect(stream.streamText).not.toHaveBeenCalled();
    });

    it("should ignore Send while nothing is ready", () => {
      const { result: view, stream } = setup();
      act(() => view.current.onSend(KEY));
      expect(stream.streamText).not.toHaveBeenCalled();
      expect(view.current.apiKey.snapshot.hasKey).toBe(false);
    });

    it("should clear the key and abort the request in flight when the key is cleared", async () => {
      const { result: view, stream } = await sendWithKey();
      await act(async () => view.current.apiKey.onClearKey());
      expect(stream.last().request.signal?.aborted).toBe(true);
      expect(view.current.apiKey.snapshot.hasKey).toBe(false);
      expect(view.current.answer?.notice).toEqual({ appearance: "info", title: "Stopped" });
      expect(view.current.canSend).toBe(false);
    });

    it("should clear the key error when the key is cleared", async () => {
      const { result: view } = await openReady();
      act(() => view.current.onSend("bad"));
      expect(view.current.apiKey.error).not.toBeNull();
      act(() => view.current.apiKey.onClearKey());
      expect(view.current.apiKey.error).toBeNull();
    });

    it("should never expose the raw key in the view model", async () => {
      const { result: view, stream } = await sendWithKey();
      act(() => stream.last().request.onText("Answer"));
      await act(async () => stream.last().resolve(result()));
      expect(JSON.stringify(view.current)).not.toContain(KEY);
      expect(JSON.stringify(view.current)).not.toContain(KEY.slice(9));
    });
  });
});
