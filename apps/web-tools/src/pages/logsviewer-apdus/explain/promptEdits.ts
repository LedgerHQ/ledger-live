import { buildCopyText } from "./prompt/copyText";
import { MAX_PROMPT_CHARS } from "./prompt/limits";
import type { CanaryHit, PrepareReady, PreparedRequest, SystemParts } from "./redaction/types";

export type PromptPart = "userTurn" | "systemPrompt" | "appReference";

export type PromptEdits = Readonly<Partial<Record<PromptPart, string>>>;

export type EditBlockReason = "empty-edit" | "too-large" | "leak-scan";

export type EditCheck =
  | Readonly<{ ok: true }>
  | Readonly<{ ok: false; reason: EditBlockReason; hits: readonly CanaryHit[] }>;

export const NO_EDITS: PromptEdits = Object.freeze({});

export const isEdited = (edits: PromptEdits): boolean => Object.keys(edits).length > 0;

function originalPart(request: PreparedRequest, part: PromptPart): string | undefined {
  if (part === "userTurn") return request.prompt;
  return part === "systemPrompt" ? request.system[0] : request.system[1];
}

export function editPart(
  edits: PromptEdits,
  request: PreparedRequest,
  part: PromptPart,
  value: string,
): PromptEdits {
  if (value === originalPart(request, part)) {
    return Object.fromEntries(Object.entries(edits).filter(([key]) => key !== part));
  }
  return { ...edits, [part]: value };
}

export function applyEdits(request: PreparedRequest, edits: PromptEdits): PreparedRequest {
  if (!isEdited(edits)) return request;
  const instructions = edits.systemPrompt ?? request.system[0];
  const reference = edits.appReference ?? request.system[1];
  const system: SystemParts = reference === undefined ? [instructions] : [instructions, reference];
  const prompt = edits.userTurn ?? request.prompt;
  return {
    ...request,
    system,
    prompt,
    copyText: buildCopyText(system, prompt),
    chars: system.join("").length + prompt.length,
  };
}

export function checkEdits(
  ready: PrepareReady,
  request: PreparedRequest,
  edits: PromptEdits,
  apiKey: string | null,
): EditCheck {
  if (!isEdited(edits)) return { ok: true };
  if ([...request.system, request.prompt].some(text => text.trim() === "")) {
    return { ok: false, reason: "empty-edit", hits: [] };
  }
  const reference = request.system[1] ?? "";
  if (reference.length + request.prompt.length > MAX_PROMPT_CHARS) {
    return { ok: false, reason: "too-large", hits: [] };
  }
  const scan = ready.rescan({ system: request.system, prompt: request.prompt }, apiKey);
  return scan.ok ? { ok: true } : { ok: false, reason: "leak-scan", hits: scan.hits };
}
