import type { Account } from "@ledgerhq/types-live";
import { accountModelState } from "tests/accountModelState";
import { ACCOUNT_DETAIL_OPERATIONS_QUERY } from "../hooks/useAccountReads";

export const accountDetailState = (accounts: readonly Account[]) =>
  accountModelState(accounts, { operationsQuery: ACCOUNT_DETAIL_OPERATIONS_QUERY });
