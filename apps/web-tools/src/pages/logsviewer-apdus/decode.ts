import { parseApdu, parseResponse } from "./apdu";
import { createAppTracker, type NamedAppState } from "./apps";
import {
  COMMON_CLA_PREFIX,
  MAX_PENDING_HINTS,
  OS_LABEL,
  UNKNOWN_APP_LABEL,
  UNKNOWN_REQUEST_NAME,
} from "./constants";
import { groupExchanges, pluralize } from "./grouping";
import { describeStatus, resolveCommand, type ResolvedCommand } from "./naming";
import { normalizeLogs, toChronological } from "./normalize";
import type {
  ApduLayer,
  ApduSourceLog,
  AppEvidence,
  AppState,
  DecodeDeps,
  DecodedApduLogs,
  DecodedExchange,
  DecodeMode,
  ParsedApdu,
  RawExchange,
} from "./types";

type DecodeContext = { kitApp?: string; actionApp?: string };

type AppPick = {
  layer: ApduLayer;
  evidence: AppEvidence;
  tableApp?: string;
  label?: string;
  uncertain: boolean;
  libraryHost?: string;
};

type Draft = Omit<DecodedExchange, "outcome" | "statusLabel" | "statusDetails" | "sentence">;

const UNRESOLVED_REQUEST: ResolvedCommand = {
  name: UNKNOWN_REQUEST_NAME,
  source: "generic",
  candidates: [],
  entries: [],
  consumedHints: 0,
};

function pickApp(
  apdu: ParsedApdu | undefined,
  openApp: AppState,
  context: DecodeContext,
  isDashboard: (name?: string) => boolean,
  aliasApp: DecodeDeps["aliasApp"],
): AppPick {
  const observed = openApp.certainty === "observed";
  const libraryHost = openApp.library;
  if (apdu?.key.startsWith(COMMON_CLA_PREFIX) || isDashboard(openApp.name)) {
    return { layer: "os", evidence: observed ? "tracked" : "inferred", uncertain: false };
  }
  const { kitApp } = context;
  const kitAppFitsOpenApp =
    openApp.name === undefined || libraryHost !== undefined || aliasApp(openApp.name) === kitApp;
  if (kitApp !== undefined && kitAppFitsOpenApp) {
    return {
      layer: "app",
      evidence: "tracked",
      tableApp: kitApp,
      label: kitApp,
      uncertain: false,
      libraryHost,
    };
  }
  if (openApp.name !== undefined && libraryHost === undefined) {
    return {
      layer: "app",
      evidence: observed ? "tracked" : "inferred",
      tableApp: aliasApp(openApp.name),
      label: openApp.name,
      uncertain: !observed,
    };
  }
  if (context.actionApp !== undefined) {
    const { actionApp } = context;
    return {
      layer: "app",
      evidence: "inferred",
      tableApp: aliasApp(actionApp),
      label: actionApp,
      uncertain: false,
      libraryHost,
    };
  }
  return { layer: "unknown", evidence: "inferred", uncertain: false, libraryHost };
}

function contextAfterObservation(
  context: DecodeContext,
  observed: NamedAppState,
  aliasApp: DecodeDeps["aliasApp"],
): DecodeContext {
  if (observed.library !== undefined) return context;
  return {
    kitApp: context.kitApp === aliasApp(observed.name) ? context.kitApp : undefined,
    actionApp: context.actionApp === observed.name ? context.actionApp : undefined,
  };
}

function appLabelOf(pick: AppPick, resolved: ResolvedCommand): string {
  if (pick.layer === "os") return OS_LABEL;
  const base = pick.label ?? resolved.appLabelApp;
  if (base === undefined) return UNKNOWN_APP_LABEL;
  const doubt = pick.uncertain || resolved.source === "guess" ? "?" : "";
  const via = pick.libraryHost === undefined ? "" : ` (via ${pick.libraryHost})`;
  return `${base}${doubt}${via}`;
}

function noticesOf(mode: DecodeMode, exchanges: readonly DecodedExchange[]): string[] {
  const notices: string[] = [];
  const beforeAnyApp = exchanges.filter(
    exchange => exchange.layer === "unknown" && exchange.openApp.certainty === "unknown",
  ).length;
  if (beforeAnyApp) {
    notices.push(
      `${pluralize(beforeAnyApp, "exchange")} ran before any app was identified; their names are guesses`,
    );
  }
  const unanswered = exchanges.filter(exchange => exchange.outcome === "no-response").length;
  if (unanswered) notices.push(`${pluralize(unanswered, "request")} got no response`);
  if (mode === "text")
    notices.push("Older log format: rebuilt from text lines without session ids");
  if (mode === "mixed") notices.push("This export mixes legacy and DMK transports");
  return notices;
}

export function decodeApduLogs(logs: readonly ApduSourceLog[], deps: DecodeDeps): DecodedApduLogs {
  const { registry, aliasApp } = deps;
  const { events, mode } = normalizeLogs(toChronological(logs), registry);
  const dashboardNames = new Set(registry.dashboardNames);
  const isDashboard = (name?: string) => name !== undefined && dashboardNames.has(name);
  const tracker = createAppTracker(isDashboard);
  const drafts: Draft[] = [];
  let hints: string[] = [];
  let adjacentHint: string | undefined;
  let context: DecodeContext = {};
  let resultTarget: Draft | undefined;

  const resolveExchange = (raw: RawExchange): Draft => {
    const apdu = raw.request === undefined ? undefined : parseApdu(raw.request);
    const response = raw.response === undefined ? undefined : parseResponse(raw.response);
    const openApp = tracker.before(raw.channel);
    const osVersion = tracker.osVersion();
    const pick = pickApp(apdu, openApp, context, isDashboard, aliasApp);
    const resolved = apdu
      ? resolveCommand({
          apdu,
          layer: pick.layer,
          tableApp: pick.tableApp,
          libraryHost: pick.libraryHost,
          hints,
          adjacentHint,
          registry,
        })
      : UNRESOLVED_REQUEST;
    const observed = tracker.after(raw.channel, {
      apdu,
      response,
      entries: resolved.entries,
      layer: pick.layer,
    });
    if (observed) context = contextAfterObservation(context, observed, aliasApp);
    hints = hints.slice(resolved.consumedHints);
    adjacentHint = undefined;
    return {
      raw,
      apdu,
      response,
      openApp,
      osVersion,
      tableApp: pick.tableApp ?? resolved.tableApp,
      appEvidence: pick.evidence,
      layer: pick.layer,
      appLabel: appLabelOf(pick, resolved),
      name: resolved.name,
      nameSource: resolved.source,
      candidates: resolved.candidates,
      logHint: resolved.logHint,
      entries: resolved.entries,
    };
  };

  events.forEach(event => {
    switch (event.kind) {
      case "hint":
        hints = [...hints, event.name].slice(-MAX_PENDING_HINTS);
        adjacentHint = event.name;
        return;
      case "context":
        context = {
          kitApp: event.kitApp ?? context.kitApp,
          actionApp: event.actionApp ?? context.actionApp,
        };
        return;
      case "intentEnd":
        context = {};
        return;
      case "result":
        if (resultTarget) resultTarget.kitResult = event.result;
        resultTarget = undefined;
        return;
      case "exchange": {
        const draft = resolveExchange(event.exchange);
        drafts.push(draft);
        resultTarget = draft;
      }
    }
  });

  const described: DecodedExchange[] = drafts.map(draft => {
    const status = describeStatus({
      statusWord: draft.response?.statusWord,
      entries: draft.entries,
      tableApp: draft.tableApp,
      kitResult: draft.kitResult,
      transportError: draft.raw.transportError,
      registry,
    });
    return {
      ...draft,
      outcome: status.outcome,
      statusLabel: status.label,
      statusDetails: status.details,
      sentence: "",
    };
  });

  const groups = groupExchanges(described);
  const exchanges = groups.flatMap(group => group.items);
  return { mode, exchanges, groups, notices: noticesOf(mode, exchanges) };
}
