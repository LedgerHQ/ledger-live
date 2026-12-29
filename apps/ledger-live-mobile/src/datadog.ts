import Config from "react-native-config";
import {
  TrackingConsent,
  DatadogProvider,
  DdLogs,
  BatchSize,
  BatchProcessingLevel,
  UploadFrequency,
  VitalsUpdateFrequency,
} from "@datadog/mobile-react-native";
import type {
  PartialInitializationConfiguration,
  RumConfigurationOptions,
  LogsConfigurationOptions,
} from "@datadog/mobile-react-native";
import type { LogEvent } from "@ledgerhq/live-common/hooks/useBroadcast";
import {
  decodeAccountId,
  decodeTokenAccountIdSync,
  getAccountCurrency,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import type { AccountLike, AnyAccountId } from "@ledgerhq/types-live";
import type { Features } from "@shared/feature-flags";
import { ScreenName } from "./const";
import type {
  ParamsTrackingPredicate,
  ViewTrackingPredicate,
} from "@datadog/mobile-react-navigation";
import { EXCLUDED_ERROR_DESCRIPTION, EXCLUDED_LOGS_ERROR_NAME } from "./utils/constants";
import { buildFeatureFlagTags } from "./utils/datadogUtils";
import {
  toBroadcastFailureLog,
  toBroadcastLogEvent,
} from "@ledgerhq/live-common/hooks/broadcastLog";
import {
  createCoinModuleCallTransmitter,
  readCoinObservabilityConfig,
  type CoinModuleCallEvent,
} from "@features/platform-coin-observability";
import {
  toDatadogBroadcastLog,
  toDatadogSettlementLog,
  type LogEvent as TransactionLogEvent,
} from "@ledgerhq/transaction-observability";
import {
  containsIdentifiers,
  scrubAccountIdentifiers,
  scrubResourceUrl,
} from "@features/platform-observability-redaction";

type DatadogRemoteParams = NonNullable<Features["llmDatadog"]["params"]>;
type ErrorEventMapper = NonNullable<RumConfigurationOptions["errorEventMapper"]>;
type ActionEventMapper = NonNullable<RumConfigurationOptions["actionEventMapper"]>;
type ResourceEventMapper = NonNullable<RumConfigurationOptions["resourceEventMapper"]>;
type LogEventMapper = NonNullable<LogsConfigurationOptions["logEventMapper"]>;

const clientTokenVar = Config.DATADOG_CLIENT_TOKEN_VAR;
const applicationIdVar = Config.DATADOG_APPLICATION_ID_VAR;

const clientToken = process.env[`${clientTokenVar}`] || Config[`${clientTokenVar}`] || "";
const applicationId = process.env[`${applicationIdVar}`] || Config[`${applicationIdVar}`] || "";

export const isDatadogEnabled =
  !!clientToken && !!applicationId && !(Config.MOCK || Config.E2E || Config.DETOX);

let recording = false;
/** Identifies the latest initialization: an older one finishing late must not open the gate. */
let initialization = 0;

/**
 * Whether an event sent now is recorded: the provider is initialized and the user granted
 * tracking consent. Unlike `isDatadogEnabled`, this follows the feature flag and the consent.
 */
export const isDatadogRecording = (): boolean => recording;

/** Closes the recording gate (feature flag off, ...) and discards the initialization in flight. */
export const stopDatadogRecording = (): void => {
  initialization++;
  recording = false;
};

const baseConfig = {
  clientToken,
  env: Config.DATADOG_ENV || "",
  site: Config.DATADOG_SITE || "",
  service: Config.APP_NAME || "",
};

/**
 * Initializes the Datadog provider with the specified configuration and tracking consent.
 *
 * This function checks if Datadog is enabled via environment variables. If enabled,
 * it remaps the remote feature-flag parameters (still expressed in the flat v2 shape) onto the
 * SDK v3 nested configuration (rumConfiguration / logsConfiguration / traceConfiguration), merges
 * them with the base configuration and the provided tracking consent, then initializes the provider.
 *
 * @param remoteParams - Remote feature-flag parameters (`llmDatadog.params`) overriding the base settings.
 * @param trackingConsent - The user's tracking consent status, used to configure Datadog tracking behavior.
 * @returns A promise that resolves when the Datadog provider has been initialized, or immediately if Datadog is not enabled.
 */
export const initializeDatadogProvider = async (
  remoteParams: DatadogRemoteParams,
  trackingConsent: TrackingConsent,
) => {
  if (!isDatadogEnabled) {
    return;
  }
  const current = ++initialization;
  recording = false;

  const {
    serviceName,
    batchProcessingLevel,
    batchSize,
    uploadFrequency,
    vitalsUpdateFrequency,
    sessionSamplingRate,
    resourceTracingSamplingRate,
    longTaskThresholdMs,
    nativeInteractionTracking,
    nativeLongTaskThresholdMs,
    nativeViewTracking,
    trackBackgroundEvents,
    trackFrustrations,
    bundleLogsWithRum,
    bundleLogsWithTraces,
  } = remoteParams;

  const config: PartialInitializationConfiguration = {
    ...baseConfig,
    ...(serviceName ? { service: serviceName } : {}),
    ...(batchProcessingLevel
      ? { batchProcessingLevel: BatchProcessingLevel[batchProcessingLevel] }
      : {}),
    ...(batchSize ? { batchSize: BatchSize[batchSize] } : {}),
    ...(uploadFrequency ? { uploadFrequency: UploadFrequency[uploadFrequency] } : {}),
    trackingConsent,
    rumConfiguration: {
      applicationId,
      ...(sessionSamplingRate !== undefined ? { sessionSampleRate: sessionSamplingRate } : {}),
      ...(resourceTracingSamplingRate !== undefined
        ? { resourceTraceSampleRate: resourceTracingSamplingRate }
        : {}),
      ...(longTaskThresholdMs !== undefined
        ? { longTaskThresholdMs: longTaskThresholdMs === false ? 0 : longTaskThresholdMs }
        : {}),
      ...(nativeLongTaskThresholdMs !== undefined
        ? {
            nativeLongTaskThresholdMs:
              nativeLongTaskThresholdMs === false ? 0 : nativeLongTaskThresholdMs,
          }
        : {}),
      ...(nativeInteractionTracking !== undefined ? { nativeInteractionTracking } : {}),
      ...(nativeViewTracking !== undefined ? { nativeViewTracking } : {}),
      ...(vitalsUpdateFrequency
        ? { vitalsUpdateFrequency: VitalsUpdateFrequency[vitalsUpdateFrequency] }
        : {}),
      ...(trackBackgroundEvents !== undefined ? { trackBackgroundEvents } : {}),
      ...(trackFrustrations !== undefined ? { trackFrustrations } : {}),
    },
    logsConfiguration: {
      ...(bundleLogsWithRum !== undefined ? { bundleLogsWithRum } : {}),
      ...(bundleLogsWithTraces !== undefined ? { bundleLogsWithTraces } : {}),
    },
    traceConfiguration: {},
  };

  await DatadogProvider.initialize(config);
  if (current !== initialization) return;
  recording = trackingConsent === TrackingConsent.GRANTED;
};

/**
 * Helper function to check if an error name (type) should be excluded.
 * @param errorName The name/type of the error from Datadog's RUM event.
 * @returns True if the error name is in the exclusion list, false otherwise.
 */
const isExcludedErrorName = (errorName: string): boolean => {
  return EXCLUDED_LOGS_ERROR_NAME.includes(errorName);
};

/**
 * Helper function to check if an error description (message) should be excluded.
 * Handles both string and RegExp patterns for robust matching.
 * @param errorDescription The message of the error from Datadog's RUM event.
 * @returns True if the error description matches any exclusion pattern, false otherwise.
 */
const isExcludedErrorDescription = (errorDescription: string): boolean => {
  return EXCLUDED_ERROR_DESCRIPTION.some(pattern => {
    if (typeof pattern === "string") {
      return errorDescription.includes(pattern);
    } else if (pattern instanceof RegExp) {
      return pattern.test(errorDescription);
    }
    return false;
  });
};

// The SDK's own copy of an uncaught error, with its raw message, stack, cause and properties.
const RAW_ERROR_ATTRIBUTE = "_dd.error.raw";

const withoutRawError = (context: object): object =>
  Object.fromEntries(Object.entries(context).filter(([key]) => key !== RAW_ERROR_ATTRIBUTE));

/**
 * The custom errorEventMapper function for Datadog RUM.
 * This function is called for every RUM error event before it is sent to Datadog.
 * @param event The RUMErrorEvent object.
 * @returns The modified RUMErrorEvent object, or null if the event should be dropped.
 */
export const customErrorEventMapper: (disableErrorTracking: boolean) => ErrorEventMapper =
  disableErrorTracking => event => {
    if (
      disableErrorTracking ||
      isExcludedErrorName(event.stacktrace) ||
      isExcludedErrorDescription(event.message)
    ) {
      return null; // Return null to drop the event
    }

    return {
      ...event,
      message: scrubAccountIdentifiers(event.message),
      stacktrace: scrubAccountIdentifiers(event.stacktrace),
      context: {
        ...withoutRawError(event.context),
        featureFlags: buildFeatureFlagTags(),
      },
    };
  };

const ACTION_NAME_SEPARATOR = "-";

const actionNameHoldsIdentifier = (name: string): boolean =>
  [name, ...name.split(ACTION_NAME_SEPARATOR)].some(part => containsIdentifiers(part));

/**
 * Custom event mapper for action events.
 * Drops rather than renames: the SDK ignores a renamed action.
 * @param event The ActionEvent object to map.
 * @returns The mapped ActionEvent object.
 */
export const customActionEventMapper: ActionEventMapper = event => {
  if (!event || actionNameHoldsIdentifier(event.name)) return null;
  return {
    ...event,
    context: {
      ...event.context,
      featureFlags: buildFeatureFlagTags(),
    },
  };
};

/**
 * Custom event mapper for log events.
 * @param event The LogEvent object to map.
 * @returns The mapped LogEvent object.
 */
export const customLogEventMapper: LogEventMapper = event => {
  if (!event) return null;
  const { message, errorMessage, stacktrace } = event;
  return {
    ...event,
    message: scrubAccountIdentifiers(message),
    ...(errorMessage && { errorMessage: scrubAccountIdentifiers(errorMessage) }),
    ...(stacktrace && { stacktrace: scrubAccountIdentifiers(stacktrace) }),
    context: {
      ...event.context,
      featureFlags: buildFeatureFlagTags(),
    },
  };
};

type RequestType = typeof XMLHttpRequest;

const DATADOG_TRACKING_CONTEXT = "_datadog_xhr";
const REACT_NATIVE_REQUEST_URL = "_url";

type TrackedRequest = XMLHttpRequest & {
  [DATADOG_TRACKING_CONTEXT]?: { url?: unknown };
  [REACT_NATIVE_REQUEST_URL]?: unknown;
};

const requestTypesWithScrubbing = new WeakSet<RequestType>();

/**
 * Scrubs the URL the Datadog SDK reports for each tracked request, when the request is sent.
 * Install it once, before the SDK starts tracking resources.
 */
export function scrubTrackedRequestUrls(
  requestType: RequestType | undefined = globalThis.XMLHttpRequest,
): void {
  if (!requestType || requestTypesWithScrubbing.has(requestType)) return;
  requestTypesWithScrubbing.add(requestType);

  const send = requestType.prototype.send;
  requestType.prototype.send = function sendWithScrubbedUrl(
    this: TrackedRequest,
    ...args: Parameters<XMLHttpRequest["send"]>
  ) {
    const tracking = this[DATADOG_TRACKING_CONTEXT];
    if (tracking && typeof tracking.url === "string") {
      tracking.url = scrubResourceUrl(tracking.url);
    }
    return send.apply(this, args);
  };
}

const isKnownUrl = (url: unknown): url is string => typeof url === "string" && url !== "";

const urlOf = (request: TrackedRequest): string | undefined =>
  [
    request[DATADOG_TRACKING_CONTEXT]?.url,
    request.responseURL,
    request[REACT_NATIVE_REQUEST_URL],
  ].find(isKnownUrl);

/** Drops a resource whose URL is unknown or still holds an identifier. */
export const customResourceEventMapper: ResourceEventMapper = event => {
  try {
    const request: TrackedRequest | undefined = event.resourceContext;
    const url = request && urlOf(request);
    return url !== undefined && !containsIdentifiers(url) ? event : null;
  } catch {
    return null;
  }
};

export function broadcastLogger(event: LogEvent): void {
  if (!isDatadogEnabled) return;

  if (event.status === "success") {
    DdLogs.info("broadcast_success", { event: toBroadcastLogEvent(event) });
  } else {
    const { event: loggedEvent, errorContext, error, errorGroup } = toBroadcastFailureLog(event);
    DdLogs.error("broadcast_failure", error.name, error.message, error.stack ?? "", {
      event: loggedEvent,
      errorContext,
      error: { group: errorGroup },
    });
  }
}

const transmitCoinModuleCall = createCoinModuleCallTransmitter(readCoinObservabilityConfig);

/**
 * Coin-module call sink, gated on the `coinObservability` flag. Sampling and the failure cap are
 * applied before the SDK, so a dropped event never crosses the native bridge.
 */
export function coinModuleCallLogger(event: CoinModuleCallEvent): void {
  if (!isDatadogEnabled) return;
  const sampling = transmitCoinModuleCall(event);
  if (!sampling) return;

  // The sampling attributes let a dashboard correct for sampling: see `CoinModuleCallSampling`.
  const coinModule = { ...event, ...sampling };
  if (event.status === "failure") {
    DdLogs.error("coin_module_call", { coinModule });
  } else {
    DdLogs.info("coin_module_call", { coinModule });
  }
}

/**
 * Broadcast outcomes seen at the bridge seam, for every family and every route. Gated on the
 * `coinObservability` flag too; never sampled, since there are a few per user action.
 */
export function transactionBroadcastLogger(event: TransactionLogEvent): void {
  if (!isDatadogEnabled || !readCoinObservabilityConfig()) return;

  const log = toDatadogBroadcastLog(event);
  if (!log) return;

  if (log.status === "success") {
    DdLogs.info(log.message, { broadcast: log.attributes });
  } else {
    // No error kind, message or stack: the mapper keeps only the error's name and category.
    DdLogs.error(log.message, { broadcast: log.attributes });
  }
}

/**
 * On-chain settlement outcomes once a pending operation settles or expires, for every family and
 * route. Gated on Datadog enablement and the `coinObservability` flag; never sampled.
 */
export function transactionSettlementLogger(event: TransactionLogEvent): void {
  if (!isDatadogEnabled || !readCoinObservabilityConfig()) return;

  const log = toDatadogSettlementLog(event);
  if (!log) return;

  switch (log.status) {
    case "settled_success":
      DdLogs.info(log.message, { settlement: log.attributes });
      break;
    case "expired_unconfirmed":
      DdLogs.warn(log.message, { settlement: log.attributes });
      break;
    case "settled_failed":
      DdLogs.error(log.message, { settlement: log.attributes });
      break;
  }
}

// Skipped, not renamed to null: the SDK must still record the route or it discards the next tab.
export const viewTrackingPredicate: ViewTrackingPredicate = ({ name }) =>
  name !== ScreenName.Portfolio;

const currencyIdOfAccountId = (accountId: AnyAccountId): string =>
  accountId.includes("+")
    ? decodeTokenAccountIdSync(accountId).tokenId
    : decodeAccountId(accountId).currencyId;

const stringParam = (value: unknown): string | undefined =>
  typeof value === "string" && value !== "" ? value : undefined;

const viewCurrencyId = (name: string, params: Record<string, unknown>): string | undefined => {
  const currencyId = stringParam(params.currencyId);
  const accountId = stringParam(params.accountId);
  switch (name) {
    case ScreenName.AssetDetail:
      return currencyId;
    case ScreenName.AccountDetail:
      return accountId && currencyIdOfAccountId(accountId);
    case ScreenName.Account:
      if (currencyId) return currencyId;
      if (params.account) return getAccountCurrency(params.account as AccountLike).id;
      return accountId && currencyIdOfAccountId(accountId);
    default:
      return undefined;
  }
};

// Params, not a view name: a renamed view loses its grouped URL in Datadog.
export const paramsTrackingPredicate: ParamsTrackingPredicate = ({ name, params }) => {
  let currencyId: string | undefined;
  try {
    currencyId = params ? viewCurrencyId(name, params) : undefined;
  } catch {
    return undefined;
  }
  return currencyId && !containsIdentifiers(currencyId) ? { currencyId } : undefined;
};
