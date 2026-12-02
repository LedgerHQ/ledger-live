import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ClaudeClientError,
  type ClaudeErrorKind,
  type ClaudeTextRequest,
  type ClaudeTextResult,
} from "@shared/ai-claude";
import type { ApduRegistry, ExchangeGroup } from "../types";
import { guardAnswer } from "./answerGuard";
import type { ApiKeyRejection, ApiKeySnapshot, ApiKeyVault } from "./apiKeyVault";
import {
  ANSWER_COPIED_TEXT,
  CLAUDE_EFFORT,
  COPY_FAILED_TEXT,
  EDIT_HELP_TEXT,
  LEAK_SCAN_HELP_TEXT,
  PROMPT_COPIED_TEXT,
  blockedText,
  editBlockedText,
  errorNotice,
  keyErrorText,
  keyScope,
  noteLines,
  outcomeNotice,
  requestFacts,
  selectionSummary,
  servedFacts,
  stoppedNotice,
  type Fact,
  type Notice,
  type SelectionSummary,
} from "./explainMessages";
import {
  NO_EDITS,
  applyEdits,
  checkEdits,
  editPart,
  isEdited,
  type EditCheck,
  type PromptEdits,
  type PromptPart,
} from "./promptEdits";
import { requestContainsKey } from "./prepareExplanation";
import type {
  CanaryHit,
  ExplainInput,
  PrepareBlocked,
  PreparedRequest,
  PrepareReady,
  PrepareResult,
} from "./redaction/types";
import { rehydrate } from "./rehydrate";

export type ExplainPorts = Readonly<{
  prepare: (input: ExplainInput) => Promise<PrepareResult>;
  streamText: (request: ClaudeTextRequest) => Promise<ClaudeTextResult>;
  writeClipboard: (text: string) => Promise<boolean>;
}>;

export type ExplainViewModelInput = Readonly<{
  groups: readonly ExchangeGroup[];
  registry: ApduRegistry;
  deviceModelId?: string | null;
  vault: ApiKeyVault;
  ports: ExplainPorts;
}>;

export type PromptCheck =
  | Readonly<{ status: "passed" }>
  | Readonly<{
      status: "blocked";
      message: string;
      hits: readonly CanaryHit[];
      help: string;
    }>;

export type ExplainPreview =
  | Readonly<{ status: "preparing" }>
  | Readonly<{
      status: "blocked";
      message: string;
      hits: readonly CanaryHit[];
      help: string | null;
    }>
  | Readonly<{
      status: "ready";
      userTurn: string;
      systemPrompt: string;
      appReference: string | null;
      edited: boolean;
      check: PromptCheck;
      facts: readonly Fact[];
      notes: readonly string[];
    }>;

export type ApiKeyModel = Readonly<{
  snapshot: ApiKeySnapshot;
  scope: string;
  remember: boolean;
  onRememberChange: (remember: boolean) => void;
  error: string | null;
  fieldGeneration: number;
  onTypedChange: (typed: boolean) => void;
  onClearKey: () => void;
}>;

export type AnswerModel = Readonly<{
  waiting: boolean;
  text: string;
  showRealValues: boolean;
  canShowRealValues: boolean;
  onShowRealValuesChange: (show: boolean) => void;
  linksRemoved: boolean;
  mentionsSecrets: boolean;
  notice: Notice | null;
  served: readonly Fact[];
  canRetry: boolean;
  onRetry: () => void;
  canCopy: boolean;
  onCopyAnswer: () => void;
  copyStatus: string | null;
}>;

export type ExplainViewModel = Readonly<{
  selection: SelectionSummary;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onOpenChange: (open: boolean) => void;
  preview: ExplainPreview;
  onEditPrompt: (part: PromptPart, value: string) => void;
  onResetPrompt: () => void;
  apiKey: ApiKeyModel;
  answer: AnswerModel | null;
  canCopyPrompt: boolean;
  onCopyPrompt: () => void;
  promptCopyStatus: string | null;
  canSend: boolean;
  streaming: boolean;
  onSend: (rawKey?: string) => void;
  onStop: () => void;
}>;

type PreparedState = Readonly<{ status: "preparing" }> | PrepareResult;

type AnswerBase = Readonly<{ text: string; rehydration: ReadonlyMap<string, string> }>;

type AnswerState =
  | (AnswerBase & Readonly<{ phase: "idle" | "streaming" | "stopped" }>)
  | (AnswerBase & Readonly<{ phase: "done"; result: ClaudeTextResult }>)
  | (AnswerBase & Readonly<{ phase: "error"; kind: ClaudeErrorKind; requestId: string | null }>);

type CopyStatus = "idle" | "copied" | "failed";

const PREPARING: PreparedState = Object.freeze({ status: "preparing" });

const IDLE_ANSWER: AnswerState = Object.freeze({
  phase: "idle",
  text: "",
  rehydration: new Map<string, string>(),
});

const INTERNAL_BLOCK: PrepareBlocked = Object.freeze({
  status: "blocked",
  reason: "internal",
  hits: Object.freeze([]),
});

const KEY_IN_PAYLOAD_BLOCK: PrepareBlocked = Object.freeze({
  status: "blocked",
  reason: "leak-scan",
  hits: Object.freeze([Object.freeze({ rule: "R16", where: "copyText", excerpt: "(api key)" })]),
});

const COPY_TEXT: Readonly<Record<CopyStatus, string | null>> = {
  idle: null,
  copied: PROMPT_COPIED_TEXT,
  failed: COPY_FAILED_TEXT,
};

const ANSWER_COPY_TEXT: Readonly<Record<CopyStatus, string | null>> = {
  idle: null,
  copied: ANSWER_COPIED_TEXT,
  failed: COPY_FAILED_TEXT,
};

function toPromptCheck(check: EditCheck): PromptCheck {
  return check.ok
    ? { status: "passed" }
    : {
        status: "blocked",
        message: editBlockedText(check.reason),
        hits: check.hits,
        help: EDIT_HELP_TEXT,
      };
}

function toBlockedPreview(prepared: PrepareBlocked): ExplainPreview {
  return {
    status: "blocked",
    message: blockedText(prepared.reason),
    hits: prepared.hits,
    help: prepared.reason === "leak-scan" ? LEAK_SCAN_HELP_TEXT : null,
  };
}

function toReadyPreview(
  prepared: PrepareReady,
  request: PreparedRequest,
  edits: PromptEdits,
  check: EditCheck,
): ExplainPreview {
  const { system, prompt } = request;
  return {
    status: "ready",
    userTurn: prompt,
    systemPrompt: system[0],
    appReference: system[1] ?? null,
    edited: isEdited(edits),
    check: toPromptCheck(check),
    facts: requestFacts(request),
    notes: noteLines(prepared.notes),
  };
}

type Review = Readonly<{
  preview: ExplainPreview;
  request: PreparedRequest | null;
  sendable: boolean;
}>;

const PREPARING_REVIEW: Review = Object.freeze({
  preview: PREPARING,
  request: null,
  sendable: false,
});

function reviewOf(prepared: PreparedState, edits: PromptEdits, apiKey: string | null): Review {
  if (prepared.status === "preparing") return PREPARING_REVIEW;
  if (prepared.status === "blocked") {
    return { preview: toBlockedPreview(prepared), request: null, sendable: false };
  }
  const request = applyEdits(prepared.request, edits);
  const check = checkEdits(prepared, request, edits, apiKey);
  return {
    preview: toReadyPreview(prepared, request, edits, check),
    request,
    sendable: check.ok,
  };
}

function answerNotice(answer: AnswerState): Notice | null {
  switch (answer.phase) {
    case "done":
      return outcomeNotice(answer.result);
    case "error":
      return errorNotice(answer.kind, answer.requestId);
    case "stopped":
      return stoppedNotice();
    default:
      return null;
  }
}

function toFailure(error: unknown): Readonly<{ kind: ClaudeErrorKind; requestId: string | null }> {
  return error instanceof ClaudeClientError
    ? { kind: error.kind, requestId: error.requestId }
    : { kind: "unknown", requestId: null };
}

export function useExplainViewModel({
  groups,
  registry,
  deviceModelId,
  vault,
  ports,
}: ExplainViewModelInput): ExplainViewModel {
  const snapshot = useSyncExternalStore(vault.subscribe, vault.snapshot);
  const [open, setOpen] = useState(false);
  const [prepared, setPrepared] = useState<PreparedState>(PREPARING);
  const [answer, setAnswer] = useState<AnswerState>(IDLE_ANSWER);
  const [promptCopy, setPromptCopy] = useState<CopyStatus>("idle");
  const [answerCopy, setAnswerCopy] = useState<CopyStatus>("idle");
  const [showRealValues, setShowRealValues] = useState(false);
  const [remember, setRemember] = useState(false);
  const [keyError, setKeyError] = useState<ApiKeyRejection | null>(null);
  const [fieldGeneration, setFieldGeneration] = useState(0);
  const [typed, setTyped] = useState(false);
  const [edits, setEdits] = useState<PromptEdits>(NO_EDITS);
  const runRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      runRef.current += 1;
      controllerRef.current?.abort();
    },
    [],
  );

  const resetSession = useCallback(() => {
    runRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    setPrepared(PREPARING);
    setAnswer(IDLE_ANSWER);
    setPromptCopy("idle");
    setAnswerCopy("idle");
    setShowRealValues(false);
    setKeyError(null);
    setEdits(NO_EDITS);
    setTyped(false);
    return runRef.current;
  }, []);

  const onOpen = useCallback(() => {
    const run = resetSession();
    setOpen(true);
    const input: ExplainInput = { groups, registry, deviceModelId, apiKey: vault.peekForSend() };
    ports.prepare(input).then(
      result => {
        if (runRef.current === run) setPrepared(result);
      },
      () => {
        if (runRef.current === run) setPrepared(INTERNAL_BLOCK);
      },
    );
  }, [resetSession, groups, registry, deviceModelId, vault, ports]);

  const onClose = useCallback(() => {
    resetSession();
    setOpen(false);
  }, [resetSession]);

  const onOpenChange = useCallback(
    (next: boolean) => (next ? onOpen() : onClose()),
    [onOpen, onClose],
  );

  const send = useCallback(
    async (ready: PrepareReady, request: PreparedRequest) => {
      const apiKey = vault.peekForSend();
      if (apiKey === null) return;
      if (requestContainsKey(request, apiKey)) {
        setPrepared(KEY_IN_PAYLOAD_BLOCK);
        return;
      }
      runRef.current += 1;
      const run = runRef.current;
      const isCurrent = () => runRef.current === run;
      const controller = new AbortController();
      controllerRef.current = controller;
      setShowRealValues(false);
      setAnswerCopy("idle");
      setAnswer({ phase: "streaming", text: "", rehydration: ready.rehydration });
      const append = (text: string) => {
        if (isCurrent()) setAnswer(current => ({ ...current, text: current.text + text }));
      };
      try {
        const result = await ports.streamText({
          apiKey,
          system: request.system,
          prompt: request.prompt,
          effort: CLAUDE_EFFORT,
          signal: controller.signal,
          onText: append,
          onFallback: ({ toModel }) => append(`\n(continued by ${toModel})\n`),
        });
        if (!isCurrent()) return;
        setAnswer(current => ({
          phase: "done",
          text: result.status === "refused" ? "" : current.text,
          rehydration: current.rehydration,
          result,
        }));
      } catch (error) {
        if (!isCurrent()) return;
        const { kind, requestId } = toFailure(error);
        setAnswer(current =>
          kind === "aborted"
            ? { phase: "stopped", text: current.text, rehydration: current.rehydration }
            : {
                phase: "error",
                text: current.text,
                rehydration: current.rehydration,
                kind,
                requestId,
              },
        );
      }
    },
    [vault, ports],
  );

  const hasKey = snapshot.hasKey;
  const review = useMemo(
    () => reviewOf(prepared, edits, hasKey ? vault.peekForSend() : null),
    [prepared, edits, hasKey, vault],
  );

  const onSend = useCallback(
    (rawKey?: string) => {
      if (prepared.status !== "ready") return;
      if (vault.peekForSend() === null) {
        const stored = vault.set(rawKey ?? "", remember);
        setFieldGeneration(generation => generation + 1);
        setTyped(false);
        setKeyError(stored.ok ? null : stored.reason);
        if (!stored.ok) return;
      }
      const current = reviewOf(prepared, edits, vault.peekForSend());
      if (current.request !== null && current.sendable) void send(prepared, current.request);
    },
    [prepared, edits, remember, vault, send],
  );

  const onRetry = useCallback(() => onSend(), [onSend]);

  const onEditPrompt = useCallback(
    (part: PromptPart, value: string) => {
      if (prepared.status === "ready") {
        setEdits(current => editPart(current, prepared.request, part, value));
      }
    },
    [prepared],
  );

  const onResetPrompt = useCallback(() => setEdits(NO_EDITS), []);

  const onStop = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  const onCopyPrompt = useCallback(async () => {
    const { request } = review;
    if (request === null || !review.sendable) return;
    if (requestContainsKey(request, vault.peekForSend())) {
      setPrepared(KEY_IN_PAYLOAD_BLOCK);
      return;
    }
    const run = runRef.current;
    const copied = await ports.writeClipboard(request.copyText);
    if (runRef.current === run) setPromptCopy(copied ? "copied" : "failed");
  }, [review, vault, ports]);

  const onClearKey = useCallback(() => {
    controllerRef.current?.abort();
    vault.clear();
    setKeyError(null);
    setTyped(false);
  }, [vault]);

  const guarded = useMemo(() => guardAnswer(answer.text), [answer.text]);
  const canShowRealValues = guarded.linksRemoved === 0;
  const displayedText =
    showRealValues && canShowRealValues
      ? rehydrate(guarded.text, answer.rehydration)
      : guarded.text;
  const streaming = answer.phase === "streaming";

  const onCopyAnswer = useCallback(async () => {
    const run = runRef.current;
    const copied = await ports.writeClipboard(guarded.text);
    if (runRef.current === run) setAnswerCopy(copied ? "copied" : "failed");
  }, [ports, guarded.text]);

  const answerModel: AnswerModel | null =
    answer.phase === "idle"
      ? null
      : {
          waiting: streaming && answer.text === "",
          text: displayedText,
          showRealValues: showRealValues && canShowRealValues,
          canShowRealValues,
          onShowRealValuesChange: setShowRealValues,
          linksRemoved: !canShowRealValues,
          mentionsSecrets: guarded.mentionsSecrets,
          notice: answerNotice(answer),
          served: answer.phase === "done" ? servedFacts(answer.result) : [],
          canRetry: answer.phase === "error",
          onRetry,
          canCopy: !streaming && guarded.text !== "",
          onCopyAnswer,
          copyStatus: ANSWER_COPY_TEXT[answerCopy],
        };

  return {
    selection: selectionSummary(groups),
    open,
    onOpen,
    onClose,
    onOpenChange,
    preview: review.preview,
    onEditPrompt,
    onResetPrompt,
    apiKey: {
      snapshot,
      scope: keyScope(snapshot),
      remember,
      onRememberChange: setRemember,
      error: keyError === null ? null : keyErrorText(keyError),
      fieldGeneration,
      onTypedChange: setTyped,
      onClearKey,
    },
    answer: answerModel,
    canCopyPrompt: review.sendable,
    onCopyPrompt,
    promptCopyStatus: COPY_TEXT[promptCopy],
    canSend: review.sendable && (snapshot.hasKey || typed) && !streaming,
    streaming,
    onSend,
    onStop,
  };
}
