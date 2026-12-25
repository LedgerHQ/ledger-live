import { CryptoCurrency } from "@domain/entity-currency-crypto";
import { Account } from "@ledgerhq/types-live";
import type { CannotAddReason } from "@features/flow-account-add";
import { WarningReason } from "../../domain";

export interface ActionButtonsProps {
  primaryAction: {
    text: string;
    onClick: () => void;
  };
  secondaryAction: {
    text: string;
    onClick: () => void;
  } | null;
}

export type CannotAdd = {
  message: string;
  reason?: CannotAddReason;
};

export interface AccountsWarningProps {
  warningReason: WarningReason;
  currency: CryptoCurrency;
  navigateToEditAccountName: (account: Account) => void;
  navigateToFundAccount: (account: Account) => void;
  emptyAccount?: Account;
  cannotAdd?: CannotAdd;
  isAccountSelectionFlow: boolean;
}
