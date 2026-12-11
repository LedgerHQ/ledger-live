import { useCallback, useEffect, useRef, useState } from "react";
import { shallowEqual, useDispatch, useSelector } from "react-redux";
import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import { fetchAccountData, getAccountDataRuntime } from "@domain/api-account-data";
import { selectAccountDataStatus, type AccountDataRootState } from "@domain/entity-account-data";
import { selectAccountBalances, type WithAccountBalances } from "@domain/entity-account-balance";
import {
  accountsSlice,
  discoveredAccountsCleared,
  type AccountUUID,
  type AccountsState,
} from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { ScannedAccount } from "@features/platform-account-discovery";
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
import type { AddAccountFlowProps, LeaveTrigger } from "./AddAccount.types";
import {
  addAccountNotice,
  useAddAccountLabels,
  type AddAccountNotice,
} from "./copy/useAddAccountLabels";
import {
  completing,
  finished,
  foundRowTitle,
  freshAccounts,
  rescan,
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
  completionFailure,
  continuationPlan,
  settleScan,
  type SelectedDiscoveredAccount,
} from "./logic/addAccountPlan";
import type { CompleteIntent } from "./sessions/createCompleteIntent";
import { createCompleteIntent } from "./sessions/createCompleteIntent";
import type { ScanIntent } from "./sessions/createScanIntent";
import { createScanIntent } from "./sessions/createScanIntent";

const selectAccountEntries = (state: { accountEntries: AccountsState }) => state.accountEntries;

const EMPTY_BALANCES: Readonly<Record<string, string>> = {};
const EMPTY_BALANCE_ROOT: BalanceRoot = {};

type BalanceRoot = Partial<AccountDataRootState & WithAccountBalances>;

function resolvedBalance(state: BalanceRoot, accountUUID: AccountUUID): string | undefined {
  if (!state.accountBalances || !state.accountData) return undefined;
  const amount = selectAccountBalances({ accountBalances: state.accountBalances }, accountUUID)?.[0]
    ?.balance;
  if (amount !== undefined) return amount;
  return selectAccountDataStatus({ accountData: state.accountData }, "balance", accountUUID)?.error
    ?.message;
}
const { selectAccountEntry } = accountsSlice.getSelectors();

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
  const [busy, setBusy] = useState(false);
  const labels = useAddAccountLabels();
  const awaitBalance = props.awaitBalance === true;
  const balanceRoot = useSelector(
    (state: BalanceRoot) =>
      awaitBalance
        ? { accountBalances: state.accountBalances, accountData: state.accountData }
        : EMPTY_BALANCE_ROOT,
    shallowEqual,
  );
  const [journey, setJourney] = useState<AddAccountJourney<AccountDescriptor>>(startJourney);
  const [run, setRun] = useState<Run<SetupInput, Flow> | null>(null);
  const [notice, setNotice] = useState<AddAccountNotice | undefined>();
  const [attemptOpen, setAttemptOpen] = useState(true);
  const resolvedBalances = awaitBalance
    ? Object.fromEntries(
        journey.found.flatMap(account => {
          const balance = resolvedBalance(balanceRoot, account.accountUUID);
          return balance === undefined ? [] : [[account.accountUUID, balance]];
        }),
      )
    : EMPTY_BALANCES;

  const propsRef = useRef(props);
  const journeyRef = useRef(journey);
  const entriesRef = useRef(accountEntries);
  const completionRef = useRef<CompletionStates>(new Map());
  const [completion, setCompletion] = useState<CompletionStates>(new Map());
  const remembered = useRef(new Map<AccountUUID, DiscoveredAccount>());
  const stoppedByUser = useRef(false);
  const attemptRef = useRef(1);
  const runId = useRef(0);
  const activeRun = useRef(0);
  const started = useRef(false);
  const left = useRef(false);
  const handedOff = useRef(false);
  const detached = useRef(false);
  const adding = useRef(false);
  const reported = useRef(false);
  const operationId = useRef<OperationId | null>(null);

  const beginOperation = useCallback(
    (attributes: Parameters<typeof operation.start>[0]) => {
      if (!operation.start(attributes)) return;
      operationId.current = getOperationId(ADD_ACCOUNT_OPERATION);
    },
    [operation],
  );

  const endDetachedOperation = useCallback((end: (expectedId: OperationId) => void) => {
    const expectedId = operationId.current;
    operationId.current = null;
    if (expectedId !== null) end(expectedId);
  }, []);

  const reportCancel = useCallback((trigger: LeaveTrigger) => {
    if (reported.current) return;
    reported.current = true;
    propsRef.current.onCancel(trigger);
  }, []);
  const balanceRequests = useRef(new Set<AccountUUID>());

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
        reportCancel("close");
      });
    };
  }, [dispatch, endDetachedOperation, reportCancel]);

  useEffect(() => {
    if (!awaitBalance) return;
    for (const account of journey.found) {
      if (balanceRequests.current.has(account.accountUUID)) continue;
      balanceRequests.current.add(account.accountUUID);
      void dispatch((dispatch, getState, extra) =>
        fetchAccountData("balance", account.descriptor, { maxAge: 0 })(
          dispatch,
          getState as () => AccountDataRootState,
          extra,
        ),
      );
    }
  }, [awaitBalance, dispatch, journey.found]);

  useEffect(() => {
    propsRef.current = props;
    journeyRef.current = journey;
    entriesRef.current = accountEntries;
  }, [accountEntries, journey, props]);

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

  const startAttributes = useCallback(
    (attempt: number) =>
      addAccountStartAttributes({
        currency: propsRef.current.currency,
        sourceFlow: propsRef.current.sourceFlow,
        isToken: propsRef.current.isToken,
        device: propsRef.current.device,
        attempt,
      }),
    [],
  );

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

  const leave = useCallback(
    (trigger: LeaveTrigger) => {
      if (left.current || adding.current) return;
      left.current = true;
      activeRun.current = 0;
      setRun(null);
      setAttemptOpen(false);
      remembered.current.clear();
      dispatch(discoveredAccountsCleared());
      if (operation.isActive()) operation.fail("ABANDONED", { trigger });
      reportCancel(trigger);
    },
    [dispatch, operation, reportCancel],
  );

  const failSetup = useCallback(() => {
    if (left.current || activeRun.current === 0) return;
    activeRun.current = 0;
    setRun(null);
    setAttemptOpen(false);
    operation.fail("ERROR", toErrorAttributes(asError(new Error("Add account setup failed"))));
    setNotice("scan-failed");
    setJourney(current => scanFinished(current, current.found, isHeld));
  }, [isHeld, operation]);

  const addSelected = useCallback(
    async (accounts: readonly SelectedDiscoveredAccount[]) => {
      if (accounts.length === 0 || adding.current || left.current) return;
      adding.current = true;
      setBusy(true);
      try {
        await propsRef.current.add(accounts);
        if (reported.current) return;
        handedOff.current = true;
        left.current = true;
        reported.current = true;
        setAttemptOpen(false);
        if (detached.current) {
          endDetachedOperation(expectedId =>
            succeedOperation(ADD_ACCOUNT_OPERATION, {
              attributes: { accounts_added: accounts.length },
              expectedId,
            }),
          );
        } else {
          operation.succeed({ accounts_added: accounts.length });
          dispatch(discoveredAccountsCleared());
        }
        setJourney(current => finished(current));
        setRun(null);
        propsRef.current.onComplete(accounts);
      } catch (error) {
        if (detached.current) {
          endDetachedOperation(expectedId =>
            failOperation(ADD_ACCOUNT_OPERATION, "ABANDONED", {
              attributes: { trigger: "unmount" },
              expectedId,
            }),
          );
          reportCancel("close");
          return;
        }
        if (left.current) return;
        setAttemptOpen(false);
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
      setJourney(current => scanFinished(current, found, isHeld));
      setRun(null);
      if (stopped) operation.annotate({ step: "selecting", scan_stopped_by_user: true });
      else operation.annotate({ step: "selecting" });
      const settled = settleScan(found, isHeld, error);
      if (settled.type === "choose") return;
      setAttemptOpen(false);
      if (settled.type === "succeed") {
        operation.succeed({ outcome: settled.outcome });
        setNotice(settled.notice);
        return;
      }
      operation.fail("ERROR", toErrorAttributes(settled.error));
      setNotice(settled.notice);
    },
    [isHeld, joinFound, operation],
  );

  const failCompletion = useCallback(
    (error: unknown) => {
      completionRef.current = failPending(completionRef.current, asError(error));
      setCompletion(completionRef.current);
      setRun(null);
      setJourney(current => ({ ...current, phase: "selecting" }));
      setAttemptOpen(false);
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
    remembered.current.clear();
    balanceRequests.current.clear();
    dispatch(discoveredAccountsCleared());
    let markedScanning = false;
    const { currency, sourceFlow, buildSetupInput, derive, scanRules } = propsRef.current;
    const intent = createScanIntent({
      currencyId: currency.id,
      rules: scanRules?.(),
      derive,
      readExistence: () =>
        dispatch((_dispatch, _getState, extra) =>
          existenceThroughRouter(getAccountDataRuntime(extra).router),
        ),
      isHeld: isHeldUUID,
      dispatch,
      remembered: remembered.current,
      isCurrent: () => activeRun.current === id && !left.current,
      onItems: items => {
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
  }, [dispatch, finishScan, isHeldUUID, joinFound, operation]);

  const beginCompletion = useCallback(
    (asked: readonly AccountDescriptor[]) => {
      storeCompletion(askAgain(completionRef.current, asked));
      const id = ++runId.current;
      activeRun.current = id;
      const { sourceFlow, buildSetupInput, complete } = propsRef.current;
      const intent = createCompleteIntent({
        asked,
        states: completionRef,
        complete,
        onProgress: (prompted, events) => {
          if (activeRun.current !== id) return;
          storeCompletion(
            mergeCompletionStates(completionRef.current, completionStates(prompted, events)),
          );
        },
        onFinished: events => {
          if (activeRun.current !== id) return;
          activeRun.current = 0;
          storeCompletion(
            mergeCompletionStates(
              completionRef.current,
              completionStates(
                events.map(event => event.source),
                events,
              ),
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
    [failCompletion, finishCompletion, storeCompletion],
  );

  useEffect(() => {
    if (detached.current && !handedOff.current) {
      detached.current = false;
      left.current = false;
      beginOperation(startAttributes(attemptRef.current));
      operation.annotate({ step: "preparing", accounts_scanned: 0 });
      beginScan();
      return;
    }
    if (started.current || left.current || handedOff.current) return;
    started.current = true;
    beginOperation(startAttributes(1));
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

  const foundRows = freshAccounts(journey.found, isHeldNow).filter(
    account => !awaitBalance || resolvedBalances[account.accountUUID] !== undefined,
  );
  const rows = foundRows.map(account => ({
    accountUUID: account.accountUUID,
    title: foundRowTitle(props.currency, account.candidate),
    detail: [
      awaitBalance ? resolvedBalances[account.accountUUID] : undefined,
      account.existence.used ? labels.used : labels.fresh,
      journey.selected.has(account.accountUUID) ? labels.selected : undefined,
    ]
      .filter(label => label !== undefined)
      .join(", "),
    selected: journey.selected.has(account.accountUUID),
  }));
  const balancesReady =
    !awaitBalance ||
    selectedFound(journey)
      .filter(account => !isHeldNow(account.descriptor))
      .every(account => resolvedBalances[account.accountUUID] !== undefined);

  return {
    scan:
      run?.kind === "scan"
        ? {
            sourceFlow: run.sourceFlow,
            buildSetupInput: run.buildSetupInput,
            intent: run.intent,
            Executor: props.Executor,
            deviceConnectionParams: props.deviceConnectionParams,
            onStop: () => {
              stoppedByUser.current = true;
            },
            onUserCancel: () => {
              if (run.kind === "scan" && activeRun.current !== run.id) return;
              leave("close");
            },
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
      visible: journey.phase === "selecting",
      title: labels.selecting,
      rows,
      notice: notice ? addAccountNotice(notice, labels) : undefined,
      continueLabel: labels.continue,
      rescanLabel: labels.rescan,
      backLabel: labels.back,
      canContinue:
        attemptOpen &&
        balancesReady &&
        journey.phase === "selecting" &&
        !busy &&
        (plan.toAdd.length > 0 || plan.toComplete.length > 0),
      busy,
      onToggle: (accountUUID: AccountUUID) => {
        if (busy || adding.current) return;
        setJourney(current => toggleSelected(current, accountUUID));
      },
      onContinue: () => {
        setNotice(undefined);
        if (plan.toComplete.length > 0) beginCompletion(plan.toComplete);
        else void addSelected(accountsToPersist(plan));
      },
      onRescan: () => {
        if (busy) return;
        const ended = !attemptOpen;
        const attempt = ended ? attemptRef.current + 1 : attemptRef.current;
        attemptRef.current = attempt;
        if (ended) {
          setAttemptOpen(true);
          beginOperation(startAttributes(attempt));
        }
        operation.annotate({ step: "preparing", accounts_scanned: 0 });
        storeCompletion(new Map());
        setNotice(undefined);
        setJourney(current => rescan(current, ended));
        beginScan();
      },
      onBack: () => {
        if (busy) return;
        leave("back");
      },
    },
  };
}
