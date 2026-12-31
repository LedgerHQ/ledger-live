import type { Account } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { CannotAddReason } from "@features/flow-account-add";
import type { AddAccountFamilyFlow } from "../../domain";

export type AddAccountOnExecutorProps = {
  readonly currency: CryptoCurrency;
  readonly isToken: boolean;
  readonly inline: boolean;
  readonly onComplete: (accounts: Account[]) => void;
  readonly onAlreadyEmpty: (account?: Account) => void;
  readonly onCannotAdd: (message: string, reason?: CannotAddReason) => void;
  /** Resumes the caller once a family modal has onboarded and added the selected accounts. */
  readonly onOnboarded?: (accounts: Account[]) => void;
  /** Shows the family's onboarding step in the drawer for the selected accounts. */
  readonly onOnboard?: (accounts: Account[], sessionDevice?: Device) => void;
  readonly addAccountFlow?: AddAccountFamilyFlow;
};
