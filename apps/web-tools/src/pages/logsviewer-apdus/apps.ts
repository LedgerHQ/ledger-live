import { ascii, parseAppAndVersion } from "./apdu";
import {
  BOLOS_NAME,
  CLOSE_APP_KEY,
  GET_APP_AND_VERSION_KEY,
  OK_STATUS,
  OPEN_APP_KEY,
} from "./constants";
import type {
  ApduCommandEntry,
  ApduLayer,
  AppCertainty,
  AppState,
  ParsedApdu,
  ParsedResponse,
} from "./types";

export type AppObservation = {
  apdu?: ParsedApdu;
  response?: ParsedResponse;
  entries: readonly ApduCommandEntry[];
  layer: ApduLayer;
};

export type NamedAppState = AppState & { name: string };

export type AppTracker = {
  before: (channel: string) => AppState;
  osVersion: () => string | undefined;
  after: (channel: string, observation: AppObservation) => NamedAppState | undefined;
};

export type AppAliasCurrency = { family: string; managerAppName: string };

const UNKNOWN_STATE: AppState = { certainty: "unknown" };

function appState(
  name: string,
  certainty: AppCertainty,
  library?: string,
  version?: string,
): NamedAppState {
  return {
    name,
    ...(library === undefined ? {} : { library }),
    ...(version === undefined ? {} : { version }),
    certainty,
  };
}

export function createAppTracker(isDashboard: (name?: string) => boolean): AppTracker {
  const states = new Map<string, AppState>();
  let lastChannel: string | undefined;
  let osVersion: string | undefined;

  const stateOf = (channel: string): AppState => {
    const own = states.get(channel);
    if (own) return own;
    const inherited = lastChannel === undefined ? undefined : states.get(lastChannel);
    const state =
      inherited?.name === undefined
        ? UNKNOWN_STATE
        : appState(inherited.name, "assumed", inherited.library, inherited.version);
    states.set(channel, state);
    return state;
  };

  const before = (channel: string): AppState => {
    const state = stateOf(channel);
    lastChannel = channel;
    return state;
  };

  const observe = (channel: string, state: NamedAppState): NamedAppState => {
    states.set(channel, state);
    return state;
  };

  const after = (
    channel: string,
    { apdu, response, entries, layer }: AppObservation,
  ): NamedAppState | undefined => {
    if (!apdu || response?.statusWord !== OK_STATUS) return undefined;
    const current = stateOf(channel);
    if (apdu.key === GET_APP_AND_VERSION_KEY) {
      const app = parseAppAndVersion(response.data);
      if (!app) return undefined;
      const keptLibrary = current.library === app.name ? current.library : undefined;
      if (isDashboard(app.name)) osVersion = app.version;
      return observe(channel, appState(app.name, "observed", keptLibrary, app.version));
    }
    if (apdu.key === CLOSE_APP_KEY) return observe(channel, appState(BOLOS_NAME, "observed"));
    if (apdu.key === OPEN_APP_KEY && (current.name === undefined || isDashboard(current.name))) {
      return observe(channel, appState(ascii(apdu.data), "observed"));
    }
    const hostsLibrary = layer === "app" && entries.some(entry => entry.triggersDisconnection);
    if (hostsLibrary && current.name !== undefined) {
      states.set(channel, appState(current.name, current.certainty, current.name, current.version));
    }
    return undefined;
  };

  return { before, osVersion: () => osVersion, after };
}

export function createAppAliases(
  currencies: ReadonlyArray<AppAliasCurrency>,
  registryApps: ReadonlySet<string>,
): (deviceAppName: string) => string | undefined {
  const cache = new Map<string, string | undefined>();

  const resolve = (deviceAppName: string): string | undefined => {
    if (registryApps.has(deviceAppName)) return deviceAppName;
    const families = new Set(
      currencies
        .filter(currency => currency.managerAppName === deviceAppName)
        .map(currency => currency.family),
    );
    const matches = new Set(
      currencies
        .filter(
          currency => families.has(currency.family) && registryApps.has(currency.managerAppName),
        )
        .map(currency => currency.managerAppName),
    );
    return matches.size === 1 ? [...matches][0] : undefined;
  };

  return deviceAppName => {
    if (cache.has(deviceAppName)) return cache.get(deviceAppName);
    const alias = resolve(deviceAppName);
    cache.set(deviceAppName, alias);
    return alias;
  };
}
