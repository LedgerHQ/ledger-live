import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import { getAccountDataRuntime } from "@domain/api-account-data";
import {
  accountsSlice,
  discoveredAccountsCleared,
  type AccountUUID,
  type AccountsState,
} from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { ScannedAccount } from "@features/platform-account-discovery";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import {
  completionStates,
  dropPending,
  failPending,
  mergeCompletionStates,
  existenceThroughRouter,
  type CompletionStates,
  type DiscoveredAccount,
} from "@features/platform-account-discovery/descriptor";
import {
  failOperation,
  getOperationId,
  succeedOperation,
  toErrorAttributes,
  type OperationId,
} from "@shared/observability-operations";
import { useOperation } from "@shared/observability-operations-react";
import type {
  AddAccountFlowProps,
  AddAccountReading,
  ConnectedAddAccountDevice,
} from "./AddAccount.types";
import {
  addAccountNotice,
  useAddAccountLabels,
  type AddAccountNotice,
} from "./copy/useAddAccountLabels";
import {
  completing,
  finished,
  foundAccountName,
  freshAccounts,
  heldEmptyAccount,
  scanFinished,
  selectedFound,
  startJourney,
  toggleSelected,
  type AddAccountJourney,
  type FoundAccount,
} from "./logic/addAccountJourney";
import { ADD_ACCOUNT_OPERATION, addAccountStartAttributes } from "./logic/addAccountOperation";
import {
  accountsToPersist,
  asDiscovered,
  asError,
  askAgain,
  cannotAddReason,
  completionFailure,
  continuationPlan,
  hasNewRefusal,
  settleScan,
  withNames,
  type ScanNotice,
  type SelectedDiscoveredAccount,
} from "./logic/addAccountPlan";
import { createAddAccountTracking } from "./tracking/addAccountTracking";
import type { CompleteIntent } from "./sessions/createCompleteIntent";
import { createCompleteIntent } from "./sessions/createCompleteIntent";
import type { ScanIntent } from "./sessions/createScanIntent";
import { createScanIntent } from "./sessions/createScanIntent";
import { createScanGate, type ScanGate } from "./sessions/scanGate";
import { SHOWS_CONNECTED_INTRO_ON_PAGE } from "./sessions/connectedIntroPlacement";
import type { AddAccountFoundRow } from "./AddAccountView.types";

const selectAccountEntries = (state: { accountEntries: AccountsState }) => state.accountEntries;
const { selectAccountEntry } = accountsSlice.getSelectors();

/** An account read by UUID, `null` when the read failed. */
type Readings = Readonly<Record<string, AddAccountReading | null>>;

const NO_READINGS: Readings = {};

type Names = ReadonlyMap<AccountUUID, string>;

const NO_NAMES: Names = new Map();

type Run<SetupInput, Flow extends string> =
  | {
      readonly kind: "scan";
      readonly id: number;
      readonly intent: ScanIntent;
      readonly sourceFlow: Flow;
      readonly buildSetupInput: () => Promise<SetupInput>;
    }
  | {
      readonly kind: "complete";
      readonly id: number;
      readonly intent: CompleteIntent;
      readonly sourceFlow: Flow;
      readonly buildSetupInput: () => Promise<SetupInput>;
    };

export function useAddAccountFlowViewModel<SetupInput, Flow extends string>(
  props: AddAccountFlowProps<SetupInput, Flow>,
) {
  const dispatch = useDispatch<ThunkDispatch<unknown, unknown, UnknownAction>>();
  const accountEntries = useSelector(selectAccountEntries);
  const operation = useOperation(ADD_ACCOUNT_OPERATION, { abandonOnUnmount: false });
  const tracking = useMemo(() => createAddAccountTracking(props.sourceFlow), [props.sourceFlow]);
  const [busy, setBusy] = useState(false);
  const labels = useAddAccountLabels();
  const [journey, setJourney] = useState<AddAccountJourney<AccountDescriptor>>(startJourney);
  const [run, setRun] = useState<Run<SetupInput, Flow> | null>(null);
  const [notice, setNotice] = useState<AddAccountNotice | undefined>();
  const [scanStarted, setScanStarted] = useState(false);
  const [introHeld, setIntroHeld] = useState(false);
  const { readAccount, formatAccount } = props;
  const [readings, setReadings] = useState(NO_READINGS);
  const [names, setNames] = useState(NO_NAMES);

  const propsRef = useRef(props);
  const namesRef = useRef(names);
  const labelsRef = useRef(labels);
  const journeyRef = useRef(journey);
  const entriesRef = useRef(accountEntries);
  const completionRef = useRef<CompletionStates>(new Map());
  const [completion, setCompletion] = useState<CompletionStates>(new Map());
  const remembered = useRef(new Map<AccountUUID, DiscoveredAccount>());
  const stoppedByUser = useRef(false);
  const runId = useRef(0);
  const activeRun = useRef(0);
  const started = useRef(false);
  const left = useRef(false);
  const handedOff = useRef(false);
  const detached = useRef(false);
  const adding = useRef(false);
  const scanGate = useRef<ScanGate | undefined>(undefined);
  const scanStop = useRef<(() => void) | undefined>(undefined);
  const reported = useRef(false);
  const readRequests = useRef(new Set<AccountUUID>());
  const readScan = useRef(new AbortController());
  const operationId = useRef<OperationId | null>(null);
  const attempt = useRef(1);
  const attemptFailed = useRef(false);
  const connectedDevice = useRef<ConnectedAddAccountDevice | undefined>(undefined);

  const beginOperation = useCallback(
    (attributes: Parameters<typeof operation.start>[0]) => {
      if (!operation.start(attributes)) return;
      operationId.current = getOperationId(ADD_ACCOUNT_OPERATION);
    },
    [operation],
  );

  const rememberDevice = useCallback(
    (connection: DeviceConnectionResult) => {
      const device = propsRef.current.toDevice?.(connection);
      if (!device) return;
      connectedDevice.current = device;
      operation.annotate({ device_model_id: device.modelId, transport: device.transport });
    },
    [operation],
  );

  const endDetachedOperation = useCallback((end: (expectedId: OperationId) => void) => {
    const expectedId = operationId.current;
    operationId.current = null;
    if (expectedId !== null) end(expectedId);
  }, []);

  const reportCancel = useCallback(() => {
    if (reported.current) return;
    reported.current = true;
    propsRef.current.onCancel();
  }, []);

  useEffect(() => {
    return () => {
      const alreadyLeft = left.current || handedOff.current;
      detached.current = true;
      left.current = true;
      activeRun.current = 0;
      if (!adding.current) {
        endDetachedOperation(expectedId =>
          failOperation(ADD_ACCOUNT_OPERATION, "ABANDONED", {
            attributes: { trigger: "unmount" },
            expectedId,
          }),
        );
      }
      if (!alreadyLeft) dispatch(discoveredAccountsCleared());
      queueMicrotask(() => {
        if (!detached.current || adding.current) return;
        reportCancel();
      });
    };
  }, [dispatch, endDetachedOperation, reportCancel]);

  useEffect(() => {
    propsRef.current = props;
    labelsRef.current = labels;
    journeyRef.current = journey;
    entriesRef.current = accountEntries;
    namesRef.current = names;
  }, [accountEntries, journey, labels, names, props]);

  const storeCompletion = useCallback((next: CompletionStates) => {
    completionRef.current = next;
    setCompletion(next);
  }, []);

  const isHeldUUID = useCallback(
    (accountUUID: AccountUUID) => selectAccountEntry(entriesRef.current, accountUUID) !== undefined,
    [],
  );
  const isHeldNow = useCallback(
    (descriptor: AccountDescriptor) =>
      selectAccountEntry(accountEntries, computeAccountUUID(descriptor)) !== undefined,
    [accountEntries],
  );
  const isHeld = useCallback(
    (descriptor: AccountDescriptor) => isHeldUUID(computeAccountUUID(descriptor)),
    [isHeldUUID],
  );

  useEffect(() => {
    if (!readAccount) return;
    const { signal } = readScan.current;
    for (const { accountUUID, descriptor } of journey.found) {
      if (readRequests.current.has(accountUUID) || isHeldNow(descriptor)) continue;
      readRequests.current.add(accountUUID);
      const settle = (reading: AddAccountReading | null) => {
        if (signal.aborted) return;
        setReadings(current => ({ ...current, [accountUUID]: reading }));
      };
      void readAccount(descriptor, signal).then(settle, () => settle(null));
    }
  }, [isHeldNow, journey.found, readAccount]);

  useEffect(() => {
    const scan = readScan;
    return () => scan.current.abort();
  }, []);

  const startAttributes = useCallback(
    () =>
      addAccountStartAttributes({
        currency: propsRef.current.currency,
        sourceFlow: propsRef.current.sourceFlow,
        isToken: propsRef.current.isToken,
        device: { ...propsRef.current.device, ...connectedDevice.current },
        attempt: attempt.current,
      }),
    [],
  );

  const beginNextAttempt = useCallback(() => {
    if (!attemptFailed.current) return;
    attemptFailed.current = false;
    attempt.current += 1;
    beginOperation(startAttributes());
    operation.annotate({ step: "selecting", accounts_scanned: journeyRef.current.found.length });
  }, [beginOperation, operation, startAttributes]);

  const joinFound = useCallback(
    (items: readonly ScannedAccount[]): FoundAccount<AccountDescriptor>[] =>
      items.flatMap(item => {
        const account = remembered.current.get(item.accountUUID);
        if (!account) return [];
        return [
          {
            accountUUID: item.accountUUID,
            descriptor: account.descriptor,
            candidate: item.candidate,
            existence: item.existence,
          },
        ];
      }),
    [],
  );

  const leave = useCallback(() => {
    if (left.current || adding.current) return;
    left.current = true;
    activeRun.current = 0;
    setRun(null);
    remembered.current.clear();
    dispatch(discoveredAccountsCleared());
    if (operation.isActive()) operation.fail("ABANDONED", { trigger: "close" });
    reportCancel();
  }, [dispatch, operation, reportCancel]);

  const handOff = useCallback(
    (notifyApp: () => void) => {
      handedOff.current = true;
      left.current = true;
      reported.current = true;
      remembered.current.clear();
      dispatch(discoveredAccountsCleared());
      notifyApp();
    },
    [dispatch],
  );

  const handOffDeadEnd = useCallback(
    (notice: ScanNotice) => {
      const { onCannotAdd } = propsRef.current;
      if (!onCannotAdd) return false;
      handOff(() =>
        onCannotAdd(addAccountNotice(notice, labelsRef.current), cannotAddReason(notice)),
      );
      return true;
    },
    [handOff],
  );

  const failSetup = useCallback(() => {
    if (left.current || activeRun.current === 0) return;
    activeRun.current = 0;
    setRun(null);
    operation.fail("ERROR", toErrorAttributes(asError(new Error("Add account setup failed"))));
    if (handOffDeadEnd("scan-failed")) return;
    setNotice("scan-failed");
    setJourney(current => scanFinished(current, current.found, isHeld));
  }, [handOffDeadEnd, isHeld, operation]);

  const addSelected = useCallback(
    async (accounts: readonly SelectedDiscoveredAccount[]) => {
      if (accounts.length === 0 || adding.current || left.current) return;
      adding.current = true;
      setBusy(true);
      try {
        const named = withNames(accounts, namesRef.current);
        const result = await propsRef.current.add(named);
        const added = result ? result.added : accounts.length;
        if (reported.current) return;
        handedOff.current = true;
        left.current = true;
        reported.current = true;
        if (detached.current) {
          endDetachedOperation(expectedId =>
            succeedOperation(ADD_ACCOUNT_OPERATION, {
              attributes: { accounts_added: added },
              expectedId,
            }),
          );
        } else {
          operation.succeed({ accounts_added: added });
          dispatch(discoveredAccountsCleared());
        }
        setJourney(current => finished(current));
        setRun(null);
        propsRef.current.onComplete(named);
      } catch (error) {
        if (detached.current) {
          endDetachedOperation(expectedId =>
            failOperation(ADD_ACCOUNT_OPERATION, "ABANDONED", {
              attributes: { trigger: "unmount" },
              expectedId,
            }),
          );
          reportCancel();
          return;
        }
        if (left.current) return;
        attemptFailed.current = true;
        operation.fail("ERROR", toErrorAttributes(error));
        setNotice("add-failed");
      } finally {
        adding.current = false;
        setBusy(false);
      }
    },
    [dispatch, endDetachedOperation, operation, reportCancel],
  );

  const currentPlan = useCallback(
    () =>
      continuationPlan(
        selectedFound(journeyRef.current)
          .filter(account => !isHeld(account.descriptor))
          .map(asDiscovered),
        propsRef.current.needsCompletion,
        completionRef.current,
      ),
    [isHeld],
  );

  const finishScan = useCallback(
    (items: readonly ScannedAccount[], error?: unknown) => {
      const id = activeRun.current;
      if (id === 0 || left.current) return;
      activeRun.current = 0;
      const found = joinFound(items);
      const stopped = stoppedByUser.current;
      stoppedByUser.current = false;
      setRun(null);
      if (stopped) operation.annotate({ step: "selecting", scan_stopped_by_user: true });
      else operation.annotate({ step: "selecting" });
      const showSelection = () => setJourney(current => scanFinished(current, found, isHeld));
      const settled = settleScan(found, isHeld, error);
      if (settled.type === "choose") {
        showSelection();
        tracking.found();
        return;
      }
      if (settled.type === "succeed") operation.succeed({ outcome: settled.outcome });
      else operation.fail("ERROR", toErrorAttributes(settled.error));

      const { onAlreadyEmpty } = propsRef.current;
      const empty =
        settled.notice === "already-empty" ? heldEmptyAccount(found, isHeld) : undefined;
      if (empty && onAlreadyEmpty) {
        handOff(() => onAlreadyEmpty(empty.descriptor));
        return;
      }
      if (handOffDeadEnd(settled.notice)) return;

      showSelection();
      setNotice(settled.notice);
      const reason = cannotAddReason(settled.notice);
      if (reason) tracking.cannotAdd(reason);
    },
    [handOff, handOffDeadEnd, isHeld, joinFound, operation, tracking],
  );

  const failCompletion = useCallback(
    (error: unknown) => {
      completionRef.current = failPending(completionRef.current, asError(error));
      setCompletion(completionRef.current);
      setRun(null);
      setJourney(current => ({ ...current, phase: "selecting" }));
      attemptFailed.current = true;
      operation.fail("ERROR", toErrorAttributes(error));
      setNotice("completion-failed");
    },
    [operation],
  );

  const failCompletionSetup = useCallback(() => {
    if (left.current || activeRun.current === 0) return;
    activeRun.current = 0;
    failCompletion(new Error("Add account completion setup failed"));
  }, [failCompletion]);

  const finishCompletion = useCallback(() => {
    setRun(null);
    setJourney(current => ({ ...current, phase: "selecting" }));
    const plan = currentPlan();
    const persisted = accountsToPersist(plan);
    if (persisted.length > 0) {
      void addSelected(persisted);
      return;
    }
    const failure = completionFailure(
      selectedFound(journeyRef.current)
        .filter(account => !isHeld(account.descriptor))
        .map(account => account.descriptor),
      completionRef.current,
    );
    if (failure) setNotice("completion-failed");
  }, [addSelected, currentPlan, isHeld]);

  const beginScan = useCallback(() => {
    const id = ++runId.current;
    activeRun.current = id;
    stoppedByUser.current = false;
    scanStop.current = undefined;
    setScanStarted(false);
    setIntroHeld(false);
    remembered.current.clear();
    readScan.current.abort();
    readScan.current = new AbortController();
    readRequests.current.clear();
    setReadings(NO_READINGS);
    dispatch(discoveredAccountsCleared());
    let markedScanning = false;
    let trackedScanning = false;
    const trackScanning = () => {
      if (trackedScanning) return;
      trackedScanning = true;
      tracking.scanning();
    };
    const { currency, sourceFlow, buildSetupInput, derive, scanRules, ConnectedIntro } =
      propsRef.current;
    if (ConnectedIntro && !scanGate.current) scanGate.current = createScanGate(ConnectedIntro);
    const intent = createScanIntent({
      currencyId: currency.id,
      rules: scanRules?.(),
      derive: connection => {
        rememberDevice(connection);
        return derive(connection);
      },
      readExistence: () =>
        dispatch((_dispatch, _getState, extra) =>
          existenceThroughRouter(getAccountDataRuntime(extra).router),
        ),
      isHeld: isHeldUUID,
      dispatch,
      gate: scanGate.current,
      onHeld: () => {
        if (activeRun.current === id) setIntroHeld(true);
      },
      remembered: remembered.current,
      isCurrent: () => activeRun.current === id && !left.current,
      onStarted: () => {
        if (activeRun.current !== id) return;
        trackScanning();
        setScanStarted(true);
      },
      onItems: (items, stop) => {
        scanStop.current = stop;
        if (!markedScanning) {
          markedScanning = true;
          operation.annotate({ step: "scanning" });
        }
        operation.annotate({ accounts_scanned: items.length });
        if (activeRun.current !== id) return;
        setJourney(current =>
          current.phase === "scanning" ? { ...current, found: joinFound(items) } : current,
        );
      },
      onFinished: (items, error) => {
        if (activeRun.current !== id) return;
        finishScan(items, error);
      },
    });
    setRun({ kind: "scan", id, intent, sourceFlow, buildSetupInput });
  }, [dispatch, finishScan, isHeldUUID, joinFound, operation, rememberDevice, tracking]);

  const mergeAttempt = useCallback(
    (attempt: CompletionStates) => {
      const before = completionRef.current;
      const merged = mergeCompletionStates(before, attempt);
      if (hasNewRefusal(before, merged)) {
        tracking.rejectedOnDevice({ ...propsRef.current.device, ...connectedDevice.current });
      }
      storeCompletion(merged);
    },
    [storeCompletion, tracking],
  );

  const beginCompletion = useCallback(
    (asked: readonly AccountDescriptor[]) => {
      storeCompletion(askAgain(completionRef.current, asked));
      const id = ++runId.current;
      activeRun.current = id;
      const { sourceFlow, buildSetupInput, complete } = propsRef.current;
      const intent = createCompleteIntent({
        asked,
        states: completionRef,
        complete: connection => {
          rememberDevice(connection);
          return complete(connection);
        },
        onProgress: (prompted, events) => {
          if (activeRun.current !== id) return;
          mergeAttempt(completionStates(prompted, events));
        },
        onFinished: events => {
          if (activeRun.current !== id) return;
          activeRun.current = 0;
          mergeAttempt(
            completionStates(
              events.map(event => event.source),
              events,
            ),
          );
          finishCompletion();
        },
        onFailed: error => {
          if (activeRun.current !== id) return;
          activeRun.current = 0;
          failCompletion(error);
        },
      });
      setJourney(current => completing(current));
      setRun({ kind: "complete", id, intent, sourceFlow, buildSetupInput });
    },
    [failCompletion, finishCompletion, mergeAttempt, rememberDevice, storeCompletion],
  );

  useEffect(() => {
    if (detached.current && !handedOff.current) {
      detached.current = false;
      left.current = false;
      beginOperation(startAttributes());
      operation.annotate({ step: "preparing", accounts_scanned: 0 });
      beginScan();
      return;
    }
    if (started.current || left.current || handedOff.current) return;
    started.current = true;
    beginOperation(startAttributes());
    operation.annotate({ step: "preparing", accounts_scanned: 0 });
    beginScan();
  }, [beginOperation, beginScan, operation, startAttributes]);

  const plan = continuationPlan(
    selectedFound(journey)
      .filter(account => !isHeldNow(account.descriptor))
      .map(asDiscovered),
    props.needsCompletion,
    completion,
  );

  const keepsAddedRows = busy || journey.phase === "done";
  const isRowHidden = (descriptor: AccountDescriptor) =>
    isHeldNow(descriptor) &&
    !(keepsAddedRows && journey.selected.has(computeAccountUUID(descriptor)));
  const isRead = (accountUUID: AccountUUID) => !readAccount || readings[accountUUID] !== undefined;
  const listedAccounts = freshAccounts(journey.found, isRowHidden).filter(account =>
    isRead(account.accountUUID),
  );
  const renamed = (accountUUID: AccountUUID) => {
    const name = names.get(accountUUID);
    return name ? { name } : undefined;
  };
  const editName = (accountUUID: AccountUUID) => {
    const account = journey.found.find(found => found.accountUUID === accountUUID);
    if (!account || busy || adding.current || left.current) return;
    const { name } = renamed(accountUUID) ?? foundAccountName(props.currency, account.candidate);
    props.editAccountName?.(name, next =>
      setNames(current => new Map(current).set(accountUUID, next)),
    );
  };
  const sections = <Row>(toRow: (row: AddAccountFoundRow) => Row) => {
    const rowsWhere = (used: boolean) =>
      listedAccounts
        .filter(account => account.existence.used === used)
        .map(account => {
          const reading = readings[account.accountUUID];
          return toRow({
            accountUUID: account.accountUUID,
            ...foundAccountName(props.currency, account.candidate),
            ...(reading ? formatAccount?.(reading) : undefined),
            ...renamed(account.accountUUID),
          });
        });
    const usedRows = rowsWhere(true);
    return [
      { id: "used" as const, title: labels.found(usedRows.length), rows: usedRows },
      { id: "new" as const, title: labels.newAccount, rows: rowsWhere(false) },
    ].filter(section => section.rows.length > 0);
  };
  const networkIcon = { ledgerId: props.currency.id, ticker: props.currency.ticker };
  const selectedAreRead = selectedFound(journey)
    .filter(account => !isHeldNow(account.descriptor))
    .every(account => isRead(account.accountUUID));

  const cancelScan = () => {
    if (run?.kind === "scan" && activeRun.current !== run.id) return;
    leave();
  };
  const gate = scanGate.current;
  const introOnPage =
    SHOWS_CONNECTED_INTRO_ON_PAGE &&
    gate &&
    introHeld &&
    !scanStarted &&
    journey.phase === "scanning"
      ? { Component: gate.Component, onAllow: gate.allow, onCancel: cancelScan }
      : null;

  return {
    scan:
      run?.kind === "scan"
        ? {
            sourceFlow: run.sourceFlow,
            buildSetupInput: run.buildSetupInput,
            intent: run.intent,
            Executor: props.Executor,
            deviceConnectionParams: props.deviceConnectionParams,
            gate: SHOWS_CONNECTED_INTRO_ON_PAGE ? undefined : gate,
            hidden: SHOWS_CONNECTED_INTRO_ON_PAGE || scanStarted || !gate,
            onUserCancel: cancelScan,
            onSetupFailed: failSetup,
          }
        : null,
    complete:
      run?.kind === "complete"
        ? {
            sourceFlow: run.sourceFlow,
            buildSetupInput: run.buildSetupInput,
            intent: run.intent,
            Executor: props.Executor,
            deviceConnectionParams: props.deviceConnectionParams,
            lock: props.lock ?? null,
            onUserCancel: () => {
              if (activeRun.current === 0) return;
              activeRun.current = 0;
              storeCompletion(dropPending(completionRef.current));
              setRun(null);
              setJourney(current => ({ ...current, phase: "selecting" }));
              operation.annotate({ step: "selecting" });
            },
            onSetupFailed: failCompletionSetup,
          }
        : null,
    view: {
      intro: introOnPage,
      visible: journey.phase === "selecting" || journey.phase === "done",
      scanning:
        journey.phase === "scanning" && scanStarted
          ? {
              title: labels.scanning,
              sections: sections(row => row),
              networkIcon,
              stopLabel: labels.stop,
              onStop: () => {
                if (left.current) return;
                tracking.button("stop");
                stoppedByUser.current = true;
                scanStop.current?.();
              },
            }
          : null,
      title: labels.selecting,
      sections: sections(row => ({ ...row, selected: journey.selected.has(row.accountUUID) })),
      networkIcon,
      notice: notice ? addAccountNotice(notice, labels) : undefined,
      continueLabel:
        props.continueVariant === "share-view-key"
          ? labels.continueShareViewKey(journey.selected.size)
          : labels.continue,
      canContinue:
        selectedAreRead &&
        journey.phase === "selecting" &&
        !busy &&
        (plan.toAdd.length > 0 || plan.toComplete.length > 0),
      busy,
      onToggle: (accountUUID: AccountUUID) => {
        if (busy || adding.current || left.current) return;
        setJourney(current => toggleSelected(current, accountUUID));
      },
      onEditName: props.editAccountName ? editName : undefined,
      onContinue: () => {
        tracking.button("continue");
        setNotice(undefined);
        beginNextAttempt();
        if (plan.toComplete.length > 0) beginCompletion(plan.toComplete);
        else void addSelected(accountsToPersist(plan));
      },
    },
  };
}
