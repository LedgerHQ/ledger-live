import BigNumber from "bignumber.js";
import { firstValueFrom } from "rxjs";
import type {
  Balance,
  Operation as CoreOperation,
  Stake,
} from "@ledgerhq/coin-module-framework/api/types";
import { fromAccountRaw } from "@ledgerhq/ledger-wallet-framework/serialization/account";
import type { Account } from "@ledgerhq/types-live";
import { getCoinFrameworkAccountBridge } from "../accountBridge";
import { getAccountRawAssignHooks } from "../accountRawAssign";
import { setAccountModuleCurrencies } from "./config";
import { blockAt, save } from "./storage.fixtures";

const NOW = new Date("2026-01-01T00:00:00.000Z");
const MODULE_DATA = [/^accountModule$/, /(^|\.)extra\.accountModule$/];

export type ChainState = {
  height: number;
  balances: Balance[];
  operations: CoreOperation[];
  stakes?: Stake[];
};

export function scriptedChain() {
  let state: ChainState = { height: 0, balances: [], operations: [] };
  return {
    moveTo: (next: ChainState) => {
      state = next;
    },
    coinModule: {
      lastBlock: async () => blockAt(state.height),
      getBlockInfo: async (_: unknown, height: number) => blockAt(height),
      getBalance: async () => state.balances,
      getStakes: async () => ({ items: state.stakes ?? [] }),
      getValidators: async () => ({ items: [] }),
      getNextSequence: async () => 0n,
      listOperations: async (_: unknown, _address: string, options: { minHeight?: number }) => ({
        items: state.operations.filter(op => op.tx.block.height >= (options.minHeight ?? 0)),
      }),
    },
  };
}

const STAGES = ["first sync", "restart", "second sync"] as const;
export type Stage = (typeof STAGES)[number];
type Accounts = Record<Stage, Account>;
export type BothPaths = { current: Accounts; module: Accounts };

export type ParityCase = {
  chain: Pick<ReturnType<typeof scriptedChain>, "moveTo">;
  account: Account;
  first: ChainState;
  second: ChainState;
};

async function sync(account: Account): Promise<Account> {
  const bridge = await getCoinFrameworkAccountBridge(account.currency.family, "local");
  const update = await firstValueFrom(bridge.sync(account, { paginationConfig: {} }));
  return update(account);
}

async function restart(account: Account): Promise<Account> {
  const hooks = await getAccountRawAssignHooks(account.currency.family);
  return fromAccountRaw(save(account, hooks), hooks);
}

async function syncTwice({ chain, account, first, second }: ParityCase): Promise<Accounts> {
  chain.moveTo(first);
  const synced = await sync(account);
  const restarted = await restart(synced);
  chain.moveTo(second);
  return { "first sync": synced, restart: restarted, "second sync": await sync(restarted) };
}

export async function syncOnBothPaths(parityCase: ParityCase): Promise<BothPaths> {
  jest.useFakeTimers({
    now: NOW,
    doNotFake: ["nextTick", "setImmediate", "setTimeout", "queueMicrotask"],
  });
  try {
    setAccountModuleCurrencies(() => []);
    const current = await syncTwice(parityCase);
    setAccountModuleCurrencies(() => [parityCase.account.currency.id]);
    const module = await syncTwice(parityCase);
    return { current, module };
  } finally {
    setAccountModuleCurrencies(() => []);
    jest.useRealTimers();
  }
}

const isContainer = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  !BigNumber.isBigNumber(value) &&
  !(value instanceof Date);

function describeValue(value: unknown): string {
  if (BigNumber.isBigNumber(value)) return `BigNumber(${value.toFixed()})`;
  if (value instanceof Date) return `Date(${value.toISOString()})`;
  if (typeof value === "bigint") return `${value}n`;
  if (Array.isArray(value)) return `array of ${value.length}`;
  if (isContainer(value)) return "object";
  return JSON.stringify(value) ?? String(value);
}

function differencesBetween(current: unknown, module: unknown, path: string[] = []): string[] {
  if (Object.is(current, module) || MODULE_DATA.some(data => data.test(path.join(".")))) return [];
  const sameKind = Array.isArray(current) === Array.isArray(module);
  if (isContainer(current) && isContainer(module) && sameKind) {
    const keys = new Set([...Object.keys(current), ...Object.keys(module)]);
    return [...keys].flatMap(key => differencesBetween(current[key], module[key], [...path, key]));
  }
  const [before, after] = [describeValue(current), describeValue(module)];
  return before === after ? [] : [`${path.join(".")}: ${before} -> ${after}`];
}

/** A difference still to fix, as `path: current -> module`. */
export type KnownDifference = { reason: string; at: Stage[]; differences: string[] };

export function expectSameAccounts(
  { current, module }: BothPaths,
  known: KnownDifference[] = [],
): void {
  if (current["first sync"].accountModule || !module["first sync"].accountModule) {
    throw new Error("Both syncs took the same path");
  }
  const problems = STAGES.flatMap(stage => {
    const actual = differencesBetween(current[stage], module[stage]);
    const declared = known
      .filter(({ at }) => at.includes(stage))
      .flatMap(({ reason, differences }) => differences.map(text => ({ reason, text })));
    const undeclared = actual.filter(text => !declared.some(known => known.text === text));
    const gone = declared.filter(({ text }) => !actual.includes(text));
    return [
      ...undeclared.map(text => `${stage}, unexpected: ${text}`),
      ...gone.map(({ reason, text }) => `${stage}, no longer there: ${text} (${reason})`),
    ];
  });
  if (problems.length > 0) {
    throw new Error(`The account differs on the account module path\n${problems.join("\n")}`);
  }
}
