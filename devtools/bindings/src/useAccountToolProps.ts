import { useMemo } from "react";
import { useSelector } from "react-redux";
import type { DevToolsConfig } from "@devtools/registry";
import { accountsSlice, type AccountsState } from "@domain/entity-account";
import { serializeAccountDescriptor } from "@domain/entity-account-descriptor";

type ToolProps<Id extends DevToolsConfig[number]["id"]> = Extract<
  DevToolsConfig[number],
  { id: Id }
>["config"];

type AccountToolProps = ToolProps<"account">;

type Parts = Omit<AccountToolProps, "accounts"> & { readonly name: ToolProps<"account-name"> };

/** Both apps mount the accounts slice at `accountEntries`. */
type State = { accountEntries: AccountsState };

const { selectAccountEntries } = accountsSlice.getSelectors((state: State) => state.accountEntries);

/** The Account tool's props: the account tools' own, and its select of accounts by name and descriptor. */
export function useAccountToolProps({ name, ...tools }: Parts): AccountToolProps {
  const entries = useSelector(selectAccountEntries);
  const accounts = useMemo(
    () =>
      entries.map(({ accountUUID, descriptor }) => ({
        accountUUID,
        descriptor: serializeAccountDescriptor(descriptor),
        name: name.names.find(row => row.accountUUID === accountUUID)?.name,
      })),
    [entries, name.names],
  );
  const { balance, staking, operation, balanceHistory, receive, existence, gate } = tools;
  return useMemo(
    () => ({ accounts, balance, staking, operation, balanceHistory, receive, existence, gate }),
    [accounts, balance, staking, operation, balanceHistory, receive, existence, gate],
  );
}
