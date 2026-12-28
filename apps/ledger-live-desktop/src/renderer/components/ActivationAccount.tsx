import { useEffect, type ReactNode } from "react";
import type { AccountId } from "@domain/entity-account";
import type { Account } from "@ledgerhq/types-live";
import { useSelector } from "LLD/hooks/redux";
import { accountSelector } from "~/renderer/reducers/accounts";

export function ActivationAccount({
  accountId,
  onClose,
  children,
}: {
  accountId: AccountId;
  onClose: () => void;
  children: (account: Account) => ReactNode;
}) {
  const account = useSelector(state => accountSelector(state, { accountId }));
  useEffect(() => {
    if (!account) onClose();
  }, [account, onClose]);
  return account ? children(account) : null;
}
