import { ErrorCategory } from "./errorCategory";
import { TransactionStage, type LogEvent } from "./logEvent";
import { setTransactionObserver } from "./observer";

export type TxLifecyclePlatform = "desktop" | "mobile";
export type TxLifecyclePath = "native" | "dapp" | "earn" | "borrow";
export type TxLifecycleFailureClass =
  | "user_cancel"
  | "device_error"
  | "broadcast_error"
  | "abandoned"
  | "unknown";

type TxLifecyclePayloadBase = {
  schema_version: 1;
  path: TxLifecyclePath;
  manifest_id: string | null;
  platform: TxLifecyclePlatform;
  currency_family:
    | "solana"
    | "cosmos"
    | "tezos"
    | "near"
    | "ethereum"
    | "bitcoin"
    | "polkadot"
    | "tron"
    | "multiversx"
    | "other";
  currency_id?: string;
  network?: string;
  app_version?: string;
};

export type TxLifecyclePayload = TxLifecyclePayloadBase &
  (
    | { event: "tx_intent"; outcome?: never; failure_class?: never }
    | { event: "tx_terminal"; outcome: "success"; failure_class?: never }
    | {
        event: "tx_terminal";
        outcome: "failure";
        failure_class: TxLifecycleFailureClass;
      }
  );

/** The events the lifecycle follows: settlement outcomes are not part of an attempt. */
export type TxLifecycleLogEvent = Exclude<LogEvent, { stage: TransactionStage.Settlement }>;

/**
 * Where a payload comes from: a transaction event the observer received, an attempt a new intent
 * replaced before any terminal arrived, or an attempt the screen hosting it left behind.
 */
export type TxLifecycleSource = "event" | "superseded" | "teardown";

/**
 * A product the lifecycle is monitored for. The core tracks attempts and posts them; each
 * product says which events are its own, which kill-switch it answers to and where it posts.
 */
export type TxLifecycleProduct = {
  readonly id: string;
  /** The path this product monitors the event on; undefined when the event is not its own. */
  pathOf(event: TxLifecycleLogEvent): TxLifecyclePath | undefined;
  isEnabled(): boolean;
  baseUrl(): string;
  /** The payloads the host posts; the others only move the pending state. All when omitted. */
  reports?(payload: TxLifecyclePayload, source: TxLifecycleSource): boolean;
};

type TxLifecycleClaim = { product: TxLifecycleProduct; path: TxLifecyclePath };

/**
 * Exactly one product owns an event: the first in `products` that claims it. The list order is
 * the priority, so a manifest two products claim goes to the earlier one instead of being lost.
 */
export function resolveTxLifecycleProduct(
  products: readonly TxLifecycleProduct[],
  event: LogEvent,
): TxLifecycleClaim | undefined {
  if (event.stage === TransactionStage.Settlement) return undefined;
  for (const product of products) {
    const path = product.pathOf(event);
    if (path) return { product, path };
  }
  return undefined;
}
const CURRENCY_FAMILIES = new Set<TxLifecyclePayload["currency_family"]>([
  "solana",
  "cosmos",
  "tezos",
  "near",
  "ethereum",
  "bitcoin",
  "polkadot",
  "tron",
  "multiversx",
  "other",
]);

const FAMILY_ALIASES: Record<string, TxLifecyclePayload["currency_family"]> = {
  evm: "ethereum",
  elrond: "multiversx",
};

function normalizeFamily(family: string): TxLifecyclePayload["currency_family"] {
  const lower = family.toLowerCase();
  const alias = FAMILY_ALIASES[lower];
  if (alias) return alias;

  const candidate = lower as TxLifecyclePayload["currency_family"];
  return CURRENCY_FAMILIES.has(candidate) ? candidate : "other";
}

function failureClass(event: Extract<LogEvent, { status: "failure" }>): TxLifecycleFailureClass {
  if (event.abandoned) return "abandoned";

  switch (event.errorCategory) {
    case ErrorCategory.UserModalDismissed:
    case ErrorCategory.UserDeviceRefused:
      return "user_cancel";
    case ErrorCategory.DeviceDisconnected:
    case ErrorCategory.DeviceWrongAccount:
    case ErrorCategory.DeviceSettingRequired:
    case ErrorCategory.DeviceAppError:
      return "device_error";
    case ErrorCategory.Blockchain:
    case ErrorCategory.LedgerBackend:
    case ErrorCategory.GasInsufficientBalance:
    case ErrorCategory.GasFeeTooLow:
    case ErrorCategory.Partner:
    case ErrorCategory.Validation:
      return "broadcast_error";
    case ErrorCategory.Geolocation:
    case ErrorCategory.LedgerNoResponse:
    case ErrorCategory.BlockchainNoResponse:
    case ErrorCategory.Unknown:
      return "unknown";
  }
}

export function buildTxLifecyclePayload(
  event: TxLifecycleLogEvent,
  platform: TxLifecyclePlatform,
  path: TxLifecyclePath,
): TxLifecyclePayload {
  const base = {
    schema_version: 1 as const,
    path,
    manifest_id: event.manifestId ?? null,
    platform,
    currency_family: normalizeFamily(event.family),
    ...(event.tokenId || event.currencyId
      ? { currency_id: event.tokenId ?? event.currencyId }
      : {}),
    ...(event.currencyId ? { network: event.currencyId } : {}),
    ...(event.appVersion ? { app_version: event.appVersion } : {}),
  };

  if (event.status === "intent") {
    return { ...base, event: "tx_intent" };
  }

  if (event.status === "success") {
    return { ...base, event: "tx_terminal", outcome: "success" };
  }

  return {
    ...base,
    event: "tx_terminal",
    outcome: "failure",
    failure_class: failureClass(event),
  };
}

const TX_LIFECYCLE_PATH = "/v1/tx/lifecycle";

function withoutTrailingSlashes(base: string): string {
  let end = base.length;
  while (end > 0 && base[end - 1] === "/") end--;
  return base.slice(0, end);
}

/**
 * Hosts resolve public configuration through their own build systems:
 * desktop uses a literal `process.env` replacement and mobile uses `react-native-config`.
 */
export function normalizeTxLifecycleBaseUrl(baseUrl: string | undefined, fallback: string): string {
  return withoutTrailingSlashes(baseUrl || fallback);
}

/**
 * An attempt keeps the product that opened it, so a later config change cannot reroute it: its
 * terminal and its abandon both go to that product. `owner` is the webview monitor it belongs to.
 */
type PendingAttempt = {
  product: TxLifecycleProduct;
  base: TxLifecyclePayloadBase;
  owner?: symbol;
};

const pendingLifecycle = new Map<string, PendingAttempt>();

/** Live teardown monitors per manifest key and product, oldest first. */
const liveMonitors = new Map<string, symbol[]>();

function monitorsKey(key: string, productId: string): string {
  return `${key}|${productId}`;
}

/** Events carry no webview identity: the newest mounted webview is the one in front, signing. */
function newestMonitor(key: string, productId: string): symbol | undefined {
  return liveMonitors.get(monitorsKey(key, productId))?.at(-1);
}

/**
 * Every path but `native` runs in a webview, so its attempt is keyed by manifest and not by path:
 * a claim that moves between products mid-attempt still closes the attempt it opened.
 */
function isManifestPath(path: TxLifecyclePath): boolean {
  return path !== "native";
}

function manifestKey(platform: TxLifecyclePlatform, manifestId: string | null): string {
  return `${platform}:manifest:${manifestId ?? "unknown"}`;
}

function lifecycleKey(payload: TxLifecyclePayloadBase): string {
  return isManifestPath(payload.path)
    ? manifestKey(payload.platform, payload.manifest_id)
    : `${payload.platform}:${payload.path}`;
}

function lifecycleBase(payload: TxLifecyclePayload): TxLifecyclePayloadBase {
  return {
    schema_version: payload.schema_version,
    path: payload.path,
    manifest_id: payload.manifest_id,
    platform: payload.platform,
    currency_family: payload.currency_family,
    ...(payload.currency_id ? { currency_id: payload.currency_id } : {}),
    ...(payload.network ? { network: payload.network } : {}),
    ...(payload.app_version ? { app_version: payload.app_version } : {}),
  };
}

function sameLifecycleBase(left: TxLifecyclePayloadBase, right: TxLifecyclePayloadBase): boolean {
  return (
    left.schema_version === right.schema_version &&
    left.path === right.path &&
    left.manifest_id === right.manifest_id &&
    left.platform === right.platform &&
    left.currency_family === right.currency_family &&
    left.currency_id === right.currency_id &&
    left.network === right.network &&
    left.app_version === right.app_version
  );
}

function postTxLifecycle(
  product: TxLifecycleProduct,
  payload: TxLifecyclePayload,
  source: TxLifecycleSource,
): void {
  try {
    if (product.reports && !product.reports(payload, source)) return;
    void fetch(`${product.baseUrl()}${TX_LIFECYCLE_PATH}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Monitoring must never affect the transaction flow.
  }
}

function abandonPendingLifecycle(key: string, source: Exclude<TxLifecycleSource, "event">): void {
  const pending = pendingLifecycle.get(key);
  if (!pending) return;

  pendingLifecycle.delete(key);
  postTxLifecycle(
    pending.product,
    {
      ...pending.base,
      event: "tx_terminal",
      outcome: "failure",
      failure_class: "abandoned",
    },
    source,
  );
}

/**
 * For a product whose app reports its own terminals, the host only posts what the app cannot see:
 * an attempt still pending when the screen hosting it went away. The rest would double count.
 */
export function isTeardownAbandon(payload: TxLifecyclePayload, source: TxLifecycleSource): boolean {
  return (
    source === "teardown" &&
    payload.event === "tx_terminal" &&
    payload.outcome === "failure" &&
    payload.failure_class === "abandoned"
  );
}

export function sendTxLifecycle(product: TxLifecycleProduct, payload: TxLifecyclePayload): void {
  const key = lifecycleKey(payload);
  if (payload.event === "tx_intent") {
    const next = lifecycleBase(payload);
    const pending = pendingLifecycle.get(key);
    const owner = newestMonitor(key, product.id);
    const isManifestPending = !!pending && isManifestPath(pending.base.path);
    const enrichesDappPlaceholder =
      pending?.base.path === "dapp" &&
      pending.base.currency_family === "other" &&
      next.path === "dapp";

    // A dApp sign observable may resubscribe without representing another user attempt.
    if (isManifestPending && sameLifecycleBase(pending.base, next)) {
      if (owner && pending.product.id === product.id)
        pendingLifecycle.set(key, { ...pending, owner });
      return;
    }

    if (pending && !enrichesDappPlaceholder) abandonPendingLifecycle(key, "superseded");
    pendingLifecycle.set(key, { product, base: next, owner });
    postTxLifecycle(product, payload, "event");
    return;
  }

  const pending = pendingLifecycle.get(key);
  if (!pending) return;
  pendingLifecycle.delete(key);
  postTxLifecycle(pending.product, { ...payload, path: pending.base.path }, "event");
}

function ownsPendingDapp(key: string, productId: string | undefined): boolean {
  const pending = pendingLifecycle.get(key);
  return !!pending && (productId === undefined || pending.product.id === productId);
}

/** Closes the pending dApp attempt, only when `productId` owns it if one is named. */
export function abandonPendingDappTxLifecycle(
  platform: TxLifecyclePlatform,
  manifestId: string,
  productId?: string,
): void {
  const key = manifestKey(platform, manifestId);
  if (ownsPendingDapp(key, productId)) abandonPendingLifecycle(key, "teardown");
}

/** Drops the pending dApp attempt, only when `productId` owns it if one is named. */
export function clearPendingDappTxLifecycle(
  platform: TxLifecyclePlatform,
  manifestId: string,
  productId?: string,
): void {
  const key = manifestKey(platform, manifestId);
  if (ownsPendingDapp(key, productId)) pendingLifecycle.delete(key);
}

/**
 * Watches one webview showing `manifestId` for `product` and returns its teardown, which abandons
 * only the attempt that webview started. An attempt no live webview owns is a leftover and is
 * dropped on mount, as is any attempt of the product while its kill-switch is off.
 */
export function monitorManifestTeardown(
  platform: TxLifecyclePlatform,
  product: TxLifecycleProduct,
  manifestId: string,
  enabled: boolean,
): (() => void) | undefined {
  const key = manifestKey(platform, manifestId);
  const monitors = monitorsKey(key, product.id);
  const live = liveMonitors.get(monitors) ?? [];
  const pending = pendingLifecycle.get(key);
  if (pending?.product.id === product.id) {
    const ownedByLiveWebview = !!pending.owner && live.includes(pending.owner);
    if (!enabled || !ownedByLiveWebview) pendingLifecycle.delete(key);
  }
  if (!enabled) return;

  const token = Symbol(monitors);
  liveMonitors.set(monitors, [...live, token]);
  let closed = false;
  return () => {
    if (closed) return;
    closed = true;
    const remaining = (liveMonitors.get(monitors) ?? []).filter(monitor => monitor !== token);
    if (remaining.length > 0) liveMonitors.set(monitors, remaining);
    else liveMonitors.delete(monitors);

    const owned = pendingLifecycle.get(key);
    if (owned?.product.id === product.id && owned.owner === token && product.isEnabled()) {
      abandonPendingLifecycle(key, "teardown");
    }
  };
}

/** Drops one product's pending attempts, or every product's when none is named. */
export function clearPendingTxLifecycle(platform: TxLifecyclePlatform, productId?: string): void {
  const prefix = `${platform}:`;
  for (const [key, pending] of pendingLifecycle) {
    if (key.startsWith(prefix) && (productId === undefined || pending.product.id === productId)) {
      pendingLifecycle.delete(key);
    }
  }
}

/**
 * Sends the consent-independent lifecycle events. Separate from the Segment observer each host
 * registers: each product answers to its own kill-switch rather than to analytics consent.
 */
export function observeTxLifecycle(
  platform: TxLifecyclePlatform,
  products: readonly TxLifecycleProduct[],
): () => void {
  return setTransactionObserver(event => {
    if (event.stage === TransactionStage.Settlement) return;

    const enabled: TxLifecycleProduct[] = [];
    for (const product of products) {
      if (product.isEnabled()) enabled.push(product);
      else clearPendingTxLifecycle(platform, product.id);
    }

    // Only enabled products compete for an event: a product switched off must not take a
    // manifest away from one that is monitoring it.
    const claim = resolveTxLifecycleProduct(enabled, event);
    if (!claim) return;

    sendTxLifecycle(claim.product, buildTxLifecyclePayload(event, platform, claim.path));
  });
}
