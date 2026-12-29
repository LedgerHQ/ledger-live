import type { State } from "~/reducers/types";

const REDACTED = "[redacted]";

type AccountLike = { id: string; privateInfo?: unknown };

const activeAccounts = (state: unknown): AccountLike[] | undefined =>
  (state as Partial<State> | undefined)?.accounts?.active as AccountLike[] | undefined;

const withActiveAccounts = <S>(state: S, active: AccountLike[]): S =>
  ({
    ...state,
    accounts: { ...(state as Partial<State>).accounts, active },
  }) as S;

/** For debug tools that show or export the state: `privateInfo` holds viewing keys. */
export function redactAccountPrivateInfo<S>(state: S): S {
  const active = activeAccounts(state);
  if (!active?.some(account => account.privateInfo !== undefined)) return state;
  return withActiveAccounts(
    state,
    active.map(account =>
      account.privateInfo === undefined ? account : { ...account, privateInfo: REDACTED },
    ),
  );
}

/** Puts back the real `privateInfo` of every account whose edited copy is still redacted. */
export function restoreAccountPrivateInfo<S>(edited: S, current: unknown): S {
  const active = activeAccounts(edited);
  if (!active?.some(account => account.privateInfo === REDACTED)) return edited;
  const currentById = new Map(activeAccounts(current)?.map(account => [account.id, account]));
  return withActiveAccounts(
    edited,
    active.map(account =>
      account.privateInfo === REDACTED
        ? { ...account, privateInfo: currentById.get(account.id)?.privateInfo }
        : account,
    ),
  );
}
