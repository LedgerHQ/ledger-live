import { buildAppReference } from "./prompt/appReference";
import { buildCopyText } from "./prompt/copyText";
import { MAX_PROMPT_CHARS } from "./prompt/limits";
import { buildUserTurn, serialiseSelection } from "./prompt/selection";
import { getSystemPrompt } from "./prompt/systemPrompt";
import { scanEgress } from "./redaction/canary";
import { createWebCryptoSigner } from "./redaction/hmacSigner";
import { projectSelection } from "./redaction/project";
import { pseudonymise } from "./redaction/pseudonymise";
import type {
  BlockedReason,
  CanaryHit,
  EditableParts,
  ExplainInput,
  PrepareBlocked,
  PrepareDeps,
  PrepareResult,
  PreparedRequest,
  SystemParts,
} from "./redaction/types";
import { getVocabulary } from "./redaction/vocabulary";

const blocked = (reason: BlockedReason, hits: readonly CanaryHit[] = []): PrepareBlocked =>
  Object.freeze({ status: "blocked", reason, hits: Object.freeze([...hits]) });

const hasExchanges = (input: ExplainInput): boolean =>
  input.groups.some(group => Array.isArray(group.items) && group.items.length > 0);

export const requestContainsKey = (
  request: PreparedRequest,
  apiKey: string | null | undefined,
): boolean => typeof apiKey === "string" && apiKey !== "" && request.copyText.includes(apiKey);

const SELECTION_BLOCK = /<selection>\n([\s\S]*?)\n<\/selection>/;

export const selectionOf = (prompt: string): string => SELECTION_BLOCK.exec(prompt)?.[1] ?? prompt;

async function prepare(input: ExplainInput, deps: PrepareDeps): Promise<PrepareResult> {
  if (!hasExchanges(input)) return blocked("empty");
  const sign = await (deps.createSigner ?? createWebCryptoSigner)();
  if (!sign) return blocked("unsupported");
  const projector = deps.projector ?? projectSelection;
  const projection = projector({
    groups: input.groups,
    registry: input.registry,
    deviceModelId: input.deviceModelId,
  });
  const { payload, rehydration } = await pseudonymise(projection, sign);
  const instructions = getSystemPrompt(input.registry);
  const appReference = buildAppReference(input.registry, projection.apps);
  const selection = serialiseSelection(payload);
  const { stats } = projection;
  const prompt = buildUserTurn(selection, stats);
  if ((appReference?.length ?? 0) + prompt.length > MAX_PROMPT_CHARS) return blocked("too-large");
  const system: SystemParts = Object.freeze(
    appReference === null ? ([instructions] as const) : ([instructions, appReference] as const),
  );
  const copyText = buildCopyText(system, prompt);
  const { rawData, declassified } = projection;
  const { staticTokens } = getVocabulary(input.registry);
  const scan = scanEgress({
    copyText,
    selection,
    rawData,
    declassified,
    staticTokens,
    apiKey: input.apiKey,
  });
  if (!scan.ok) return blocked("leak-scan", scan.hits);
  const request: PreparedRequest = Object.freeze({
    system,
    prompt,
    copyText,
    exchanges: stats.exchanges,
    items: stats.items,
    omittedItems: stats.truncation?.omittedItems ?? 0,
    chars: system.join("").length + prompt.length,
  });
  const truncation = stats.truncation;
  return Object.freeze({
    status: "ready",
    request,
    rescan: (parts: EditableParts, apiKey: string | null) =>
      scanEgress({
        copyText: buildCopyText(parts.system, parts.prompt),
        selection: selectionOf(parts.prompt),
        rawData,
        declassified,
        staticTokens,
        apiKey,
      }),
    rehydration,
    notes: Object.freeze({
      lengthsOnly: stats.lengthsOnly,
      blocked: stats.blocked,
      truncated: truncation
        ? { omittedItems: truncation.omittedItems, omittedExchanges: truncation.omittedExchanges }
        : null,
    }),
  });
}

export async function prepareExplanation(
  input: ExplainInput,
  deps: PrepareDeps = {},
): Promise<PrepareResult> {
  try {
    return await prepare(input, deps);
  } catch {
    return blocked("internal");
  }
}
