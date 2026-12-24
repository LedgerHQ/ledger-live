import type {
  KeyRingActivation,
  KeyRingClient,
  KeyRingDeviceCallbacks,
  KeyRingErrorCategory,
  KeyRingFailureReason,
  KeyRingMember,
  KeyRingSession,
  KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import type { KeyRingCloudSync } from "@features/platform-wallet-sync";

/** The `flow` property of the Ledger Sync events, or none. Each app resolves it its own way. */
export type LedgerSyncFlowProperties = Readonly<{ flow?: string }>;

/** The model ids of the Ledger devices, as the analytics report them. */
export type LedgerSyncDeviceModelId =
  | "blue"
  | "nanoS"
  | "nanoSP"
  | "nanoX"
  | "stax"
  | "europa"
  | "apex";

/** What `trackLedgerSyncRejectedOnDevice` reports about the device. */
export type LedgerSyncRejectedOnDeviceProperties = Readonly<{
  modelId: LedgerSyncDeviceModelId | undefined;
  connectionType: string;
}>;

/** How a restore of `useRestoreKeyRing` ended. */
export type LedgerSyncRestoreOutcome =
  /** The key tree is stored. */
  | Readonly<{ type: "restored" }>
  /** The key tree arrived after Ledger Sync was reset: it was dropped. */
  | Readonly<{ type: "dropped" }>
  /** The backend refused or could not be reached, after 3 retries. */
  | Readonly<{ type: "failed"; error: Error }>;

/** The restore of `useRestoreKeyRing`: never runs on its own, `refetch` runs it. */
export type LedgerSyncRestore = Readonly<{
  /** Reloads the key tree from the backend and stores it. Resolves, never rejects. */
  refetch: () => Promise<LedgerSyncRestoreOutcome>;
}>;

/** What `useInitMemberKey` returns. */
export type LedgerSyncMemberKeyInit = Readonly<{
  hasMemberKey: boolean;
  /** Creates and stores a member key when this instance has none. */
  generateMemberKey: () => Promise<void>;
}>;

/** The members list of the key tree, as `useLedgerSyncMembers` returns it. */
export type LedgerSyncMembers = Readonly<{
  /** Undefined until loaded, and while this instance is not a member. */
  data: KeyRingMember[] | undefined;
  error: Error | null;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  isFetchedAfterMount: boolean;
  isPending: boolean;
  /** Fetches the list again, whether or not the query runs. A failure shows in `error`. */
  refetch: () => Promise<void>;
}>;

/** Options of `useLedgerSyncMembers`. */
export type LedgerSyncMembersOptions = Readonly<{
  client: KeyRingClient;
  /** Called once for each failing request, with the latest callback of the render. */
  onError: (error: Error) => void;
}>;

/** Options of `useLedgerSyncErrorRecovery`. */
export type LedgerSyncErrorRecoveryOptions = Readonly<{
  client: KeyRingClient;
  /** The app's move back to the activation, run after the reset and before `invalidateAuth`. */
  onReset: () => void;
  /**
   * A members `tree-not-found` that `keyRingTreeNotFoundSource` of `@features/platform-key-ring`
   * does not trace to the backend: one the client raised, or one whose source is lost. Each app
   * states its policy: no default favours one.
   * - `reset`: resets Ledger Sync, as any `tree-not-found` while the store holds a key tree.
   * - `ignore`: left to the app, whose screen stays open (the user can delete the sync from it).
   *
   * A `tree-not-found` the backend reported resets with both values.
   */
  namedTreeNotFound: "reset" | "ignore";
  /**
   * A members query that resolved no members (`LedgerSyncMembersUnresolvedError`, a `refetch`
   * without a member key). Each app states its policy: no default favours one.
   * - `ignore`: never resets.
   * - `reset-without-key-tree`: resets Ledger Sync only when the store holds no key tree either.
   */
  unresolvedMembers: "ignore" | "reset-without-key-tree";
  /** Called first with every handled error, for the app's log. */
  logError?: (error: Error) => void;
}>;

/** What `useLedgerSyncErrorRecovery` returns. */
export type LedgerSyncErrorRecovery = Readonly<{
  /** Resets, restores or ignores the key ring after `error`. A new function on each render. */
  handleError: (error: Error) => void;
}>;

/** Options of `useOnKeyRingRefreshNeeded`. */
export type KeyRingRefreshOptions = Readonly<{
  /** A restore failing with one of these categories resets Ledger Sync. */
  resetOnCategories: readonly KeyRingErrorCategory[];
  /**
   * Where the logged key tree id comes from: the store when the handler runs (`call`), or the
   * render that built the handler (`render`), whose identity then changes with the key tree id.
   */
  readTreeIdAt: "call" | "render";
}>;

/** The Cloud Sync side of `useDestroyLedgerSync`: the app's Cloud Sync client fits it. */
export type LedgerSyncCloudSyncPort = Pick<KeyRingCloudSync<unknown>, "destroy">;

/** How a `destroy` of `useDestroyLedgerSync` ended, when it did not fail. */
export type LedgerSyncDestroyOutcome =
  /**
   * The Cloud Sync data was deleted and this instance left the key tree, then Ledger Sync was
   * reset. `treeDestroyed` is true when it was the last member: the key tree is gone, not only
   * this instance.
   */
  | Readonly<{ type: "destroyed"; treeDestroyed: boolean }>
  /**
   * This instance had a member key but no key tree: there was nothing to delete remotely, and
   * Ledger Sync was reset on this instance only.
   */
  | Readonly<{ type: "local-reset" }>
  /** Nothing was done: this instance has no member key yet, so its initialization has not settled. */
  | Readonly<{ type: "unavailable"; reason: "no-member-key" }>
  /**
   * Nothing was reset: Ledger Sync was reset or joined again while `destroy` ran, so the key ring
   * it deleted the backup of is not the current one. `backupDeleted` tells whether the Cloud Sync
   * data was deleted before that was noticed; the key tree may still list this instance.
   */
  | Readonly<{ type: "superseded"; backupDeleted: boolean }>;

/** Options of `useDestroyLedgerSync`. */
export type LedgerSyncDestroyOptions = Readonly<{
  client: KeyRingClient;
  cloudSync: LedgerSyncCloudSyncPort;
  /** Before the key ring reset, when `destroy` resets (`destroyed` and `local-reset`). */
  onBeforeReset?: () => void;
  /** After the wallet sync state is cleared, when `destroy` resets. */
  onAfterReset?: () => void;
  /** When the deletion fails: `destroy` then rejects. */
  onError?: () => void;
}>;

/** The deletion of the Ledger Sync backup, as `useDestroyLedgerSync` returns it. */
export type LedgerSyncDestroy = Readonly<{
  /**
   * Deletes the Cloud Sync data and leaves the key tree, and resolves how it ended. Rejects on
   * failure, after `onError`: with `LedgerSyncDestroyPartialError` when the Cloud Sync data was
   * deleted already. The next `destroy` deletes it again, then leaves the key tree.
   */
  destroy: () => Promise<LedgerSyncDestroyOutcome>;
  isPending: boolean;
  error: Error | null;
}>;

/** Options of `useLedgerSyncServiceStatus`. */
export type LedgerSyncServiceStatusOptions = Readonly<{
  /** The app's key ring client: it reads the status of its key ring backend. */
  client: KeyRingClient;
  cloudSyncApiBaseUrl: string;
  /** False: neither status is fetched. Each app states its policy: no default favours one. */
  enabled: boolean;
}>;

/**
 * Where the combined status stands: `disabled` (the app does not ask for it), `checking` (a status
 * is missing: being fetched, waiting for the network or not started), `available` (both received),
 * `failed` (a request failed; it stays until one succeeds).
 */
export type LedgerSyncServiceState = "disabled" | "checking" | "available" | "failed";

/** The combined health of the key ring and Cloud Sync backends. */
export type LedgerSyncServiceStatus = Readonly<{
  state: LedgerSyncServiceState;
  /**
   * The first failure, key ring first; it stays until a request succeeds. Null when neither
   * failed. A key ring failure is the error of its client; a Cloud Sync one is a
   * `CloudSyncServiceStatusError`, with a kind and an HTTP status, never the url or the body.
   */
  error: Error | null;
  /** True while a status that has neither data nor failure is being fetched, from the first render. */
  isLoading: boolean;
  /** True when `error` is set. */
  isError: boolean;
}>;

/** A failure of `useLedgerSyncPairingHost` other than a closed channel. */
export type LedgerSyncPairingHostFailure = Readonly<{
  /** Undefined for an error that is not a key ring error. */
  category: KeyRingErrorCategory | undefined;
  error: Error;
  /** Shows a new QR code. */
  restart: () => void;
}>;

/** Options of `useLedgerSyncPairingHost`. */
export type LedgerSyncPairingHostOptions = Readonly<{
  client: KeyRingClient;
  /** How the joining instance sees this one. */
  memberName: string;
  /**
   * What `start` captures: the whole session, passed to the pairing (`session`), or the member
   * key only, the pairing reading the latest session (`member-key`). `start` changes identity
   * with what it captures.
   */
  startBinding: "session" | "member-key";
  /** Whether `onPaired` runs before or after the members list is invalidated. */
  notifyPaired: "before-members-refresh" | "after-members-refresh";
  /** The other instance scanned the QR code: show these digits. */
  onDisplayDigits: (digits: string) => void;
  /** The pairing succeeded and its key tree is stored. */
  onPaired: () => void;
  /** Last step of a success, after the QR code URL is cleared. */
  onDigitsCleared: () => void;
  /** The `ledgersync_activated` properties, read when this instance joins. */
  getActivatedEventProperties: () => LedgerSyncFlowProperties;
  /** Any failure but a closed channel, which restarts on its own after 30 seconds. */
  onFailure: (failure: LedgerSyncPairingHostFailure) => void;
  /**
   * The pairing was dropped: Ledger Sync was reset, or another key tree was stored, while it ran.
   * The QR code is cleared, and none of `onPaired`, `onDigitsCleared` and `onFailure` runs. Runs
   * once per dropped pairing, unless the hook started a newer pairing since: the older one then
   * ends silently.
   */
  onDropped: () => void;
}>;

/** What `useLedgerSyncPairingHost` returns. */
export type LedgerSyncPairingHost = Readonly<{
  /** The URL to show as a QR code, or null. */
  url: string | null;
  error: Error | null;
  isLoading: boolean;
  /** Starts a pairing when this instance has a member key. */
  start: () => void;
}>;

/** Options of `useLedgerSyncPairingJoin`. */
export type LedgerSyncPairingJoinOptions = Readonly<{
  client: KeyRingClient;
  /** How the hosting instance sees this one. */
  memberName: string;
  /** The `ledgersync_activated` properties, read when this instance joins. */
  getActivatedEventProperties: () => LedgerSyncFlowProperties;
  /** The pairing succeeded, after the digits state is cleared. */
  onJoined: () => void;
  /** Returns true when the app handled the failure; any other failure is thrown again. */
  onFailure: (error: unknown) => boolean;
  /**
   * The pairing was dropped: Ledger Sync was reset, or another key tree was stored, while it ran.
   * The digits state is cleared, and neither `onJoined` nor `onFailure` runs. Runs once per
   * dropped pairing, unless the hook started a newer pairing since: the older one then ends
   * silently, and its `start` resolves superseded.
   */
  onDropped: () => void;
}>;

/** How a pairing that Ledger Sync dropped ends: nothing was stored and the app was told. */
export type LedgerSyncPairingDropped = Readonly<{ type: "dropped" }>;

/** How a pairing ends that the hook replaced with a newer one: nothing done, the newer one runs. */
export type LedgerSyncPairingSuperseded = Readonly<{ type: "superseded" }>;

/** How a pairing join ends. */
export type LedgerSyncPairingJoinOutcome =
  /** The key tree was joined and stored; `onJoined` ran. */
  | Readonly<{ type: "joined" }>
  /** The pairing failed and `onFailure` handled it (returned true). */
  | Readonly<{ type: "failed" }>
  /** Ledger Sync was reset, or another key tree stored, while it ran; `onDropped` ran. */
  | LedgerSyncPairingDropped
  /** A newer `start` of the hook replaced it; no callback ran. */
  | LedgerSyncPairingSuperseded;

/** What `useLedgerSyncPairingJoin` returns. */
export type LedgerSyncPairingJoin = Readonly<{
  /** How many digits the host shows, once the pairing asks for them. */
  digitsCount: number | null;
  input: string | null;
  setInput: (input: string | null) => void;
  /**
   * Joins the key tree of the scanned host. Resolves `{ type: "joined" }` on success (`onJoined`
   * ran), `{ type: "failed" }` on a failure `onFailure` handled, `{ type: "dropped" }` when Ledger
   * Sync was reset or another key tree was stored since it started (`onDropped` ran), and
   * `{ type: "superseded" }` when a newer `start` of this hook replaced it: no callback ran and the
   * newer pairing goes on. A failure `onFailure` does not handle is thrown.
   */
  start: (scannedUrl: string, session: KeyRingSession) => Promise<LedgerSyncPairingJoinOutcome>;
  /** Sends the typed digits to the pairing. */
  sendDigits: (input: string) => boolean;
}>;

/**
 * The end of a legacy activation or removal. A refusal on the device is `rejected`, not a failure:
 * the app offers a retry. `reason` is the `KeyRingFailureReason` of `@features/platform-key-ring`.
 * `dropped`: Ledger Sync was reset while the device call ran, so its key tree belongs to a key
 * ring that is gone and was not stored. Nothing failed, and `onActivated` or `onRemoved` did not
 * run: the app shows no screen for it.
 */
export type LedgerSyncDeviceOutcome =
  | Readonly<{ type: "done" }>
  | Readonly<{ type: "dropped" }>
  | Readonly<{ type: "rejected"; error: Error }>
  | Readonly<{ type: "failed"; reason: KeyRingFailureReason; error: Error }>;

/** Options of the function `useLedgerSyncActivation` returns. */
export type LedgerSyncActivationOptions = Readonly<{
  client: KeyRingClient;
  session: KeyRingSession;
  legacyDeviceId?: string;
  callbacks?: KeyRingDeviceCallbacks;
  /**
   * Whether the activation may create the key tree of the seed when it has none. Each app states
   * its policy: no default favours one.
   */
  allowTreeCreation: boolean;
  /** Throws when the activation must not start; the error becomes the outcome. */
  assertReady?: () => void;
  /** After the key tree is stored. A throw becomes the outcome. */
  onActivated: (activation: KeyRingActivation) => void;
}>;

/** Options of the function `useLedgerSyncMemberRemoval` returns. */
export type LedgerSyncMemberRemovalOptions = Readonly<{
  client: KeyRingClient;
  session: KeyRingSession;
  member: KeyRingMember;
  legacyDeviceId?: string;
  callbacks?: KeyRingDeviceCallbacks;
  /** Throws when the removal must not start; the error becomes the outcome. */
  assertReady?: () => void;
  /** After the new key tree is stored. A throw becomes the outcome. */
  onRemoved: () => void;
}>;

/** What `useLedgerSyncResultAcceptance` returns. */
export type LedgerSyncResultAcceptance<R> = Readonly<{
  /** The last accepted result, or null. */
  resultRef: Readonly<{ current: R | null }>;
  /**
   * Stores `tree` unless Ledger Sync was reset since `runSession`, then keeps `result` and calls
   * `onFirstAccepted` for the first accepted result only. Returns whether it was accepted.
   */
  accept: (
    tree: KeyRingTreeUpdate,
    runSession: KeyRingSession,
    result: R,
    onFirstAccepted?: () => void,
  ) => boolean;
}>;
