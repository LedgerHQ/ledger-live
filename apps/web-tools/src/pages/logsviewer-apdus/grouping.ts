import { ascii, parseAppAndVersion } from "./apdu";
import { GET_APP_AND_VERSION_KEY, OK_STATUS, OPEN_APP_KEY, OUTCOME_TEXT } from "./constants";
import type { DecodedExchange, ExchangeGroup, ExchangeGroupKind } from "./types";

const TEXT_DATA_URL_PREFIX = "data:text/plain;charset=utf-8,";

export function pluralize(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

export function formatTime(time: number): string {
  return new Date(time).toISOString().slice(11, 23);
}

function commandDetail(exchange: DecodedExchange): string {
  const { apdu, layer } = exchange;
  return apdu?.key === OPEN_APP_KEY && layer === "os" ? `(${ascii(apdu.data)})` : "";
}

function appVersionDetail(exchange: DecodedExchange): string {
  const { apdu, response } = exchange;
  if (apdu?.key !== GET_APP_AND_VERSION_KEY || !response) return "";
  const app = parseAppAndVersion(response.data);
  return app ? ` (${app.name} ${app.version})` : "";
}

function outcomeText(exchange: DecodedExchange): string {
  const { outcome } = exchange;
  if (outcome === "error") return exchange.statusLabel;
  if (outcome === "ok") return `${OUTCOME_TEXT.ok}${appVersionDetail(exchange)}`;
  return OUTCOME_TEXT[outcome];
}

function statusSuffix(exchange: DecodedExchange): string {
  const statusWord = exchange.response?.statusWord;
  return statusWord !== undefined && statusWord !== OK_STATUS ? ` (${statusWord})` : "";
}

function commandHead(exchange: DecodedExchange): string {
  return `${exchange.name}${commandDetail(exchange)}`;
}

function sentenceTail(exchange: DecodedExchange): string {
  return ` → ${outcomeText(exchange)}${statusSuffix(exchange)}`;
}

function exchangeTitle(exchange: DecodedExchange): string {
  const { chunk } = exchange;
  const chunkText = chunk ? ` (chunk ${chunk.index}/${chunk.total})` : "";
  return `${commandHead(exchange)}${chunkText}${sentenceTail(exchange)}`;
}

export function formatExchangeSentence(exchange: DecodedExchange): string {
  return `${exchange.appLabel} · ${exchangeTitle(exchange)}`;
}

const COUNT_TEXT: Readonly<
  Record<Exclude<ExchangeGroupKind, "single">, (items: readonly DecodedExchange[]) => string>
> = {
  repeat: items => ` ×${items.length}`,
  chunks: items => ` (${items.length} chunks)`,
  series: items =>
    ` ×${items.length} (different ${haveSameRequests(items) ? "responses" : "requests"})`,
};

function haveSameRequests(items: readonly DecodedExchange[]): boolean {
  return items.every(item => item.raw.request === items[0].raw.request);
}

export function formatGroupTitle(group: Pick<ExchangeGroup, "kind" | "items">): string {
  const { kind, items } = group;
  const first = items[0];
  const last = items[items.length - 1];
  if (kind === "single") return exchangeTitle(first);
  return `${commandHead(first)}${COUNT_TEXT[kind](items)}${sentenceTail(last)}`;
}

export function formatGroupSentence(group: Pick<ExchangeGroup, "kind" | "items">): string {
  return `${group.items[0].appLabel} · ${formatGroupTitle(group)}`;
}

function continuesRun(previous: DecodedExchange, next: DecodedExchange): boolean {
  return (
    previous.response?.statusWord === OK_STATUS &&
    previous.raw.channel === next.raw.channel &&
    previous.apdu?.key === next.apdu?.key &&
    previous.name === next.name &&
    previous.appLabel === next.appLabel
  );
}

function isRepeat(items: readonly DecodedExchange[]): boolean {
  return (
    haveSameRequests(items) && items.every(item => item.raw.response === items[0].raw.response)
  );
}

const parametersOf = ({ apdu }: DecodedExchange): string =>
  apdu === undefined ? "" : `${apdu.p1}:${apdu.p2}`;

function hasContinuationMarker(items: readonly DecodedExchange[]): boolean {
  return new Set(items.map(parametersOf)).size > 1;
}

function kindOf(items: readonly DecodedExchange[]): ExchangeGroupKind {
  if (items.length === 1) return "single";
  if (isRepeat(items)) return "repeat";
  return hasContinuationMarker(items) ? "chunks" : "series";
}

function withSentence(exchange: DecodedExchange): DecodedExchange {
  return { ...exchange, sentence: formatExchangeSentence(exchange) };
}

function toGroup(items: DecodedExchange[]): ExchangeGroup {
  const kind = kindOf(items);
  const members =
    kind === "chunks"
      ? items.map((item, index) =>
          withSentence({ ...item, chunk: { index: index + 1, total: items.length } }),
        )
      : items.map(withSentence);
  return {
    id: `g:${items[0].raw.id}`,
    kind,
    items: members,
    sentence: formatGroupSentence({ kind, items: members }),
    outcome: members[members.length - 1].outcome,
  };
}

export function groupExchanges(decoded: readonly DecodedExchange[]): ExchangeGroup[] {
  const runs: DecodedExchange[][] = [];
  decoded.forEach(exchange => {
    const run = runs.at(-1);
    const previous = run?.at(-1);
    if (run && previous && continuesRun(previous, exchange)) run.push(exchange);
    else runs.push([exchange]);
  });
  return runs.map(toGroup);
}

export function toTranslatedText(groups: readonly ExchangeGroup[]): string {
  return groups
    .flatMap(group => group.items)
    .map(({ raw, sentence }) =>
      raw.time === undefined ? sentence : `${formatTime(raw.time)}  ${sentence}`,
    )
    .join("\n");
}

export function toApdusFile(exchanges: readonly DecodedExchange[]): string {
  return exchanges
    .flatMap(({ raw }) => [
      ...(raw.request === undefined ? [] : [`=> ${raw.request}`]),
      ...(raw.response === undefined ? [] : [`<= ${raw.response}`]),
    ])
    .join("\n");
}

export function toTextHref(text: string): string {
  return `${TEXT_DATA_URL_PREFIX}${encodeURIComponent(text)}`;
}
