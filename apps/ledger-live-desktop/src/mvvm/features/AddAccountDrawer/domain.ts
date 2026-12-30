import type { Account } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { ComponentType } from "react";
import type { AccountGate } from "@domain/entity-account-gate";
import type { AddAccountContinueVariant } from "@features/flow-account-add";

export const MODULAR_DRAWER_ADD_ACCOUNT_STEP = {
  CONNECT_YOUR_DEVICE: "CONNECT_YOUR_DEVICE",
  SCAN_ACCOUNTS: "SCAN_ACCOUNTS",
  ACCOUNTS_ADDED: "ACCOUNTS_ADDED",
  EDIT_ACCOUNT_NAME: "EDIT_ACCOUNT_NAME",
  ACCOUNTS_WARNING: "ACCOUNTS_WARNING",
  FUND_ACCOUNT: "FUND_ACCOUNT",
  SELECT_ACCOUNT: "SELECT_ACCOUNT",
} as const;

export type ModularDrawerAddAccountStep =
  (typeof MODULAR_DRAWER_ADD_ACCOUNT_STEP)[keyof typeof MODULAR_DRAWER_ADD_ACCOUNT_STEP];

export const WARNING_REASON = {
  ALREADY_EMPTY_ACCOUNT: "ALREADY_EMPTY_ACCOUNT",
  NO_ASSOCIATED_ACCOUNTS: "NO_ASSOCIATED_ACCOUNTS",
  NO_ACCOUNTS_ADDED: "NO_ACCOUNTS_ADDED",
  NO_ACCOUNTS_TO_ADD: "NO_ACCOUNTS_TO_ADD",
} as const;

export type WarningReason = (typeof WARNING_REASON)[keyof typeof WARNING_REASON];

export const ADD_ACCOUNT_OPERATION = "add_account";

/**
 * The family's part of Add Account on the Device Intent executor. UI and account status only: derivation and
 * completion stay in the coin module.
 */
export type AddAccountFamilyFlow = {
  /** Screen shown before the device connects; allowing it moves on to the executor. */
  readonly Intro?: ComponentType<{ onAllow: () => void; onCancel: () => void }>;
  /** Screen shown once the device is connected and before the scan starts; allowing it starts the scan. */
  readonly ConnectedIntro?: ComponentType<{ onAllow: () => void; onCancel: () => void }>;
  /** What the continue button commits to, worded by the flow. */
  readonly continueVariant?: AddAccountContinueVariant;
  /** Set when an account the gate flags needs onboarding: the selected accounts go to a drawer step or a modal instead of being added. */
  readonly onboarding?: {
    readonly gate: (account: Account) => AccountGate | null;
  } & (
    | { readonly Step: ComponentType<AddAccountOnboardingStepProps> }
    | { readonly modal: "MODAL_CONCORDIUM_ONBOARD_ACCOUNT" }
  );
};

/** What an onboarding drawer step gets; it adds the accounts itself and then calls `onComplete` with them. */
export type AddAccountOnboardingStepProps = {
  readonly currency: CryptoCurrency;
  readonly selectedAccounts: Account[];
  readonly sessionDevice?: Device;
  readonly onComplete: (accounts: Account[]) => void;
};
