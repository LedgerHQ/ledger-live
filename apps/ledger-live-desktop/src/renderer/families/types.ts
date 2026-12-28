import BigNumber from "bignumber.js";
import React from "react";
import { TFunction } from "i18next";
import { TransactionStatus } from "@ledgerhq/live-common/generated/types";
import { DeviceTransactionField } from "@ledgerhq/live-common/transaction/index";
import { Currency } from "@domain/entity-currency";
import { CryptoCurrency, ExplorerView } from "@domain/entity-currency-crypto";
import { TokenCurrency } from "@domain/entity-currency-token";
import { Unit } from "@domain/entity-currency-unit";
import type { Device } from "@ledgerhq/types-devices";
import {
  Account,
  AnyMessage,
  FeeStrategy,
  Operation,
  OperationType,
  ResolvedAccountBridge,
  TokenAccount,
  TransactionCommon,
  TransactionCommonRaw,
  MessageProperties,
  AccountLike,
} from "@ledgerhq/types-live";
// FIXME: ideally we need to have <A,T,TS> parametric version of StepProps
import { StepProps as SendStepProps } from "../modals/Send/types";
import { StepProps as ReceiveStepProps } from "../modals/Receive/Body";
import { ModularDrawerAddAccountFlowManagerProps } from "LLD/features/AddAccountDrawer/ModularDrawerAddAccountFlowManager";
import type { AddAccountFamilyFlow } from "LLD/features/AddAccountDrawer/domain";
import type { Features } from "@shared/feature-flags";
import type { GetReceiveFamilyConfig } from "@features/flow-receive";
import type { StakePositionDialogContentProps } from "LLD/features/StakePosition/types";
import type { SplitAddressProps } from "../components/OperationsList/AddressCellShared";
import type { Step } from "~/renderer/components/Stepper";
import type { CoinModalKey } from "./modals-loaders";
import type { AppDispatch } from "~/state-manager/configureStore";

export type AddressCellProps<O extends Operation> = {
  operation: O;
  currency: CryptoCurrency;
};

export type AmountCellExtraProps<O extends Operation> = {
  operation: O;
  unit: Unit;
  currency: CryptoCurrency;
};

export type AmountCellProps<O extends Operation> = {
  amount: BigNumber;
  operation: O;
  unit: Unit;
  currency: CryptoCurrency;
};

export type ConfirmationCellProps<O extends Operation> = {
  operation: O;
  type?: OperationType;
  isConfirmed: boolean;
  marketColor: string;
  hasFailed?: boolean;
  t: TFunction;
  withTooltip?: boolean;
  style?: React.CSSProperties;
};

export type AmountTooltipProps<O extends Operation> = {
  operation: O;
  unit: Unit;
  amount: BigNumber;
};

export type OperationDetailsPostAccountSectionProps<A extends Account, O extends Operation> = {
  operation: O;
  account: A;
  type: OperationType;
};

export type OperationDetailsExtraProps<A extends Account, O extends Operation> = {
  operation: O;
  account: A;
  type: OperationType;
};

export type EditTransactionFeatureFlagConfig = {
  enabled: boolean;
  supportedCurrencyIds?: string[];
};

export type EditTransactionFeatureFlags = Record<string, EditTransactionFeatureFlagConfig>;

export type EditTransactionModalConfig = {
  modalName: "MODAL_EVM_EDIT_TRANSACTION" | "MODAL_BITCOIN_EDIT_TRANSACTION";
  params: {
    account: AccountLike;
    parentAccount: Account | undefined;
    transactionRaw: TransactionCommonRaw;
    transactionHash: string;
  };
};

export type SummaryNetworkFeesRowProps<T extends TransactionCommon = TransactionCommon> = {
  feeTooHigh: Error;
  feesUnit: Unit;
  estimatedFees: BigNumber;
  feesCurrency: TokenCurrency | CryptoCurrency;
  transaction: T;
};

/**
 * LLD family specific that a coin family can implement
 * @template A is the account type of the family. you can set it to Account if there is no customisation of that type among the family.
 * @template T is the transaction type of the family.
 * @template TS is the transaction status type of the family.
 * @template O is the operation type of the family.
 */
export type LLDCoinFamily<
  A extends Account,
  T extends TransactionCommon,
  TS extends TransactionStatus,
  O extends Operation,
> = {
  operationDetails?: {
    /**
     * Replace address cell
     */
    addressCell?: Partial<Record<OperationType, React.ComponentType<AddressCellProps<O>>>>;

    /**
     * Custom metadata cell before the amount cell in operation row
     */
    customMetadataCell?: React.ComponentType<{ operation: O }>;

    /**
     * Cell amount before the amount cell in operation row
     */
    amountCellExtra?: Partial<Record<OperationType, React.ComponentType<AmountCellExtraProps<O>>>>;

    /**
     * Replace amount cell
     */
    amountCell?: Partial<Record<OperationType, React.ComponentType<AmountCellProps<O>>>>;

    /**
     * Override the displayed operation amount (list + details drawer)
     */
    getAmount?: (operation: O) => BigNumber;

    /**
     * Label an operation differently from its type (list + details drawer). The list shows
     * `amount`, formatted, under the label.
     */
    getTypeOverride?: (operation: O) => { i18nKey: string; amount?: string } | undefined;

    /**
     * Override the currency used to display operation fees in the details drawer
     * (e.g. Celo CIP-64 fees paid in a non-native token). Called during render
     * and may invoke React hooks; return undefined to fall back to
     * `getFeesCurrency(mainAccount)`, or null when the fee is in a currency not resolved yet, so
     * the drawer shows no fee rather than one in the wrong unit.
     */
    useFeesCurrency?: (
      operation: O,
      account: A,
    ) => CryptoCurrency | TokenCurrency | null | undefined;

    /**
     * Override the raw fee value when the on-chain magnitude differs from the
     * fee currency's native unit (e.g. Celo CIP-64 stores fees in 18-decimal
     * normalized units regardless of token decimals). Return undefined to fall
     * back to `operation.fee`.
     */
    getDisplayFee?: (
      operation: O,
      account: A,
      currency: CryptoCurrency | TokenCurrency,
    ) => BigNumber | undefined;

    /**
     * Change operation first cell (mostly icons)
     */
    confirmationCell?: Partial<
      Record<OperationType, React.ComponentType<ConfirmationCellProps<O>>>
    >;

    /**
     * Tooltip on amount in operation details drawer (upper part of screen)
     */
    amountTooltip?: Partial<Record<OperationType, React.ComponentType<AmountTooltipProps<O>>>>;

    /**
     * Open external url on operation type with an icon info
     */
    getURLWhatIsThis?: (_: { op: O; currencyId: string }) => string | null | undefined;

    /**
     * Open external url on operation fees with an icon info
     */
    getURLFeesInfo?: (_: { op: O; currencyId: string }) => string | null | undefined;

    /**
     * i18n key for the confirmation count shown after the status in the details drawer
     * (rendered with `{ count }`); return null to keep the bare "(N)".
     */
    getConfirmationsI18nKey?: (_: { currencyId: string }) => string | null | undefined;

    /**
     * Add custom component after the Account section in operation details drawer
     */
    OperationDetailsPostAccountSection?: React.ComponentType<
      OperationDetailsPostAccountSectionProps<A, O>
    >;

    /**
     * Add extra info
     */
    OperationDetailsExtra?: React.ComponentType<OperationDetailsExtraProps<A, O>>;

    /**
     * Add custom component at the end in operation details drawer
     */
    OperationDetailsPostAlert?: React.ComponentType<OperationDetailsExtraProps<A, O>>;

    /**
     * Replace split address component for specific operation type
     * @default SplitAddress from "~/renderer/components/OperationsList/AddressCellShared"
     */
    splitAddress?: Partial<Record<OperationType, React.ComponentType<SplitAddressProps>>>;
  };

  accountActions?: {
    /**
     * Custom Send button action on account page header
     */
    SendAction?: React.ComponentType<{
      account: A | TokenAccount;
      parentAccount: A | null | undefined;
      onClick: () => void;
    }>;

    /**
     * Custom Receive button action on account page header
     */
    ReceiveAction?: React.ComponentType<{
      account: A | TokenAccount;
      parentAccount: A | null | undefined;
      onClick: () => void;
    }>;
  };

  isTransferDisabled?: (account: A | TokenAccount, parentAccount: A | null | undefined) => boolean;

  /**
   * i18n key of a tag shown next to the asset name in the account page assets table
   */
  getAssetTagI18nKey?: (
    account: A | TokenAccount,
    parentAccount: A | null | undefined,
  ) => string | undefined;

  /**
   * allow to add buttons on account page header before swap and buy button
   */
  accountHeaderManageActions?: (_: {
    account: A | TokenAccount;
    parentAccount: A | null | undefined;
    source?: string;
  }) => ManageAction[] | null | undefined;

  /**
   * On confirmation screen device step allow to add multiple fields
   */
  transactionConfirmFields?: {
    fieldComponents?: Record<string, React.ComponentType<FieldComponentProps<A, T, TS>>>;

    warning?: React.ComponentType<{
      account: A | TokenAccount;
      parentAccount: A | null | undefined;
      transaction: T;
      status: TS;
      recipientWording: string;
    }>;

    title?: React.ComponentType<{
      account: A | TokenAccount;
      parentAccount: A | null | undefined;
      transaction: T;
      status: TS;
      device: Device;
    }>;

    footer?: React.ComponentType<{
      transaction: T;
    }>;
  };

  /**
   * Allow to add component between graph and delegations / operation details section
   */
  AccountBodyHeader?: React.ComponentType<{
    account: A | TokenAccount;
    parentAccount: A | null | undefined;
  }>;

  /**
   * Replaces AccountBodyHeader on the new Account Detail page (flag `accountDetail`).
   * The legacy account page keeps AccountBodyHeader.
   */
  AccountDetailDelegations?: React.ComponentType<{
    account: A | TokenAccount;
    parentAccount: A | null | undefined;
  }>;

  /**
   * Details and full exit of one staking position, inside the global stake position dialog that a
   * live app opens. A family without it refuses the live app's request.
   */
  StakePositionDialogContent?: React.ComponentType<StakePositionDialogContentProps<A>>;

  /**
   * Allow to add component below account body header
   */
  AccountSubHeader?: React.ComponentType<{
    account: A | TokenAccount;
    parentAccount: A | null | undefined;
  }>;

  /**
   * Dialog mounted once in GlobalDialogs, opened with `openFamilyDialog`, unmounted on close.
   */
  AccountDialog?: React.ComponentType<{
    account: A | TokenAccount;
    parentAccount: A | null | undefined;
    params: unknown;
    onClose: () => void;
  }>;

  AccountFooter?: React.ComponentType<{
    account: A | TokenAccount;
    parentAccount?: A | undefined | null;
    status: TS;
  }>;

  /**
   * Replace amount field on send modal
   */
  sendAmountFields?: {
    component: React.ComponentType<{
      account: A;
      /**
       * @deprecated use account instead
       */
      parentAccount: A | null | undefined;
      transaction: T;
      status: TS;
      onChange: (t: T) => void;
      updateTransaction: (updater: (t: T) => T) => void;
      mapStrategies?: (a: FeeStrategy) => FeeStrategy;
      bridgePending?: boolean;
      trackProperties?: Record<string, unknown>;
      transactionToUpdate?: T;
      disableEditGasLimit?: boolean;
    }>;
    fields?: string[];
  };

  /**
   * Allow to override default send flow steps
   */
  createSendSteps?: (disableBacks?: string[]) => Step<string, SendStepProps>[];

  /**
   * Allow a family to override the Send modal title (e.g. Zcash
   * transparent/shielded transfer types). Provided as a component so the family
   * owns its own hooks and gating (feature flags, currency checks) inside its
   * own render boundary — this keeps the Rules of Hooks satisfied regardless of
   * which family is resolved at runtime (e.g. EMPTY_FAMILY → bitcoin). Render
   * `fallback` when the override does not apply.
   */
  SendModalTitle?: React.ComponentType<{
    account: A;
    transaction: T | undefined | null;
    fallback: React.ReactNode;
  }>;

  /**
   * Allow to override the "Recipient" step in the Send modal.
   */
  SendStepRecipient?: React.ComponentType<SendStepProps>;

  /**
   * Allow to override the "Amount" step in the Send modal.
   */
  SendStepAmount?: React.ComponentType<SendStepProps>;

  /**
   * Notice rendered on the new Send flow recipient step (e.g. Zcash shielded
   * sync banner). The component owns its own gating and renders nothing when
   * it does not apply.
   *
   * When it needs to prevent the recipient step from completing/advancing (e.g.
   * the shielded sync is not complete, so signing could use an incomplete note
   * set), it reports `onBlockedChange(true)` and `onBlockedChange(false)` once
   * the block clears. Generic recipient code honors this flag to gate both the
   * completion signal and forward navigation.
   */
  SendRecipientNotice?: React.ComponentType<{
    account: A;
    transaction: T;
    status?: TS;
    onBlockedChange?: (blocked: boolean) => void;
  }>;

  /**
   * Every address by which this account can be recognized as a send
   * recipient; defaults to the account's fresh address. Lets a family declare
   * additional stable addresses of its own (e.g. Zcash's unified shielded
   * address) so pasting one resolves to the same Ledger account as its
   * transparent fresh address.
   */
  getAccountRecipientAddresses?: (account: A) => string[];

  /**
   * Allow to add a family-specific component above the recipient field in the
   * Send modal (e.g. Zcash transparent/shielded "transfer from" selector).
   * The component is responsible for its own gating (feature flags, currency
   * checks) and should render nothing when it does not apply.
   */
  SendStepRecipientFromSelector?: React.ComponentType<{
    account: A;
    transaction: T;
    onChange: (t: T) => void;
  }>;

  /**
   * Allow to add a family-specific component directly above the recipient
   * input in the Send modal (below the "transfer from" selector separator),
   * e.g. Zcash's self-transfer toggle. The component is responsible for its
   * own gating (feature flags, currency checks) and should render nothing when
   * it does not apply.
   */
  SendStepAboveRecipientInput?: React.ComponentType<{
    account: A;
    transaction: T;
    onChange: (t: T) => void;
  }>;

  /**
   * Allow to add component below recipient field
   *
   * FIXME: account will have to be A | TokenAccount
   */
  sendRecipientFields?: {
    component: React.ComponentType<{
      account: A;
      /**
       * @deprecated use account instead
       */
      parentAccount: A | undefined | null;
      transaction: T;
      status: TS;
      onChange: (t: T) => void;
    }>;
    fields?: string[];
  };

  /**
   * Allow to disable "Continue" button on Recipient step in Send modal
   */
  sendRecipientCanNext?: (status: TS) => boolean;

  /**
   * Read the memo value of a transaction for display and memo-presence checks
   */
  getMemoValue?: (transaction: T) => string | undefined;

  /**
   * Rendered for its side effects only, once a transaction has been broadcast.
   * Lets a family react to a completed send (e.g. Zcash triggers a shielded
   * resync after a private transfer so the account page converges without a
   * manual refresh).
   */
  PostBroadcastEffect?: React.ComponentType<{ account: A; transaction: T; operation: O }>;

  /**
   * Rendered for its side effects only while the Amount step is active (e.g.
   * Zcash starts a shielded resync as soon as the source pool is private, so
   * the note set is fresh by the time the user reaches signing). Provided as a
   * component, like `SendModalTitle`, so the family owns its own hooks inside
   * its own render boundary -- a family-provided hook could not keep the Rules
   * of Hooks satisfied across every family the generic mount point resolves to.
   */
  SendAmountEffect?: React.ComponentType<{ account: A; transaction: T }>;

  /**
   * Rendered as its own step of the new send flow, right after the user picks a
   * balance pool and before the recipient step (e.g. Aleo refreshes its private
   * records when the private balance is picked). The flow moves on only when
   * `onComplete` is called, so a family with nothing to do for the picked pool
   * calls it straight away; `onClose` closes the whole flow.
   */
  SendBalanceTypeSync?: React.ComponentType<{
    account: A;
    transaction: T;
    onComplete: () => void;
    onClose: () => void;
  }>;

  /** Extra row rendered in the Amount step footer, right under the network fees. */
  SendAmountFooterRow?: React.ComponentType<{
    account: A;
    transaction: T;
    status?: TS;
    bridgePending?: boolean;
  }>;

  /**
   *  One time modal that is trigger only one time on a account that never send
   */
  sendWarning?: {
    // FIXME: StepProps is not the right type here: we could precide the type with A,T,TS
    component: React.ComponentType<SendStepProps>;
    footer: React.ComponentType<SendStepProps>;
  };

  /**
   * One time modal that is trigger only one time on a account that never send
   */
  receiveWarning?: {
    // FIXME: StepProps is not the right type here: we could precide the type with A,T,TS
    component: React.ComponentType<ReceiveStepProps>;
    footer: React.ComponentType<ReceiveStepProps>;
  };

  /**
   * Component that change footer of graph
   */
  AccountBalanceSummaryFooter?: React.ComponentType<{
    account: A | TokenAccount;
    counterValue: Currency;
    discreetMode: boolean;
  }>;

  /**
   * Replaces AccountBalanceSummaryFooter on the new Account Detail page (flag `accountDetail`).
   * The legacy account page keeps AccountBalanceSummaryFooter.
   */
  AccountDetailBalanceSummary?: React.ComponentType<{
    account: A | TokenAccount;
    counterValue: Currency;
    discreetMode: boolean;
  }>;

  /**
   * Opt-in or allow to add token for coin that need
   */
  tokenList?: {
    hasSpecificTokenWording?: boolean;
    ReceiveButton?: React.ComponentType<{
      account: A;
      onClick: () => void;
    }>;
  };

  /**
   * For a coin where an asset must be added to the account before it can be received (Algorand
   * opt-in, Stellar add asset, Hedera association): opens that flow. The new Account Detail page
   * shows its "Add asset" action only for a family that defines it.
   */
  addAssetAction?: (args: { account: A; dispatch: AppDispatch }) => void;

  /**
   * Opens what the new receive screen asks for when the account cannot receive yet, such as the
   * token to add. Without it, the screen shows no button.
   */
  receiveGateAction?: (args: { account: A; token?: TokenCurrency; dispatch: AppDispatch }) => void;

  /**
   * Opens the family's token management. The account settings of the new Account Detail and
   * Crypto addresses pages show "Manage assets" only for a family that defines it, when
   * `canManage` is true.
   */
  manageAssetsAction?: {
    canManage: (account: A) => boolean;
    open: (args: { account: A; dispatch: AppDispatch }) => void;
  };

  /** Overrides `currency.tokenTypes`. Read it through `useTokenTypes` */
  getTokenTypes?: (currency: CryptoCurrency) => string[];

  /**
   * Allow to add component below the token select on Account step in Receive modal
   */
  StepReceiveAccountCustomAlert?: React.ComponentType<ReceiveStepProps & { account: AccountLike }>;

  /**
   * Configuration for receive tokens mode using cal-client
   * When present, the receive flow will use useTokensData hook instead of listTokensForCryptoCurrency
   */
  receiveTokensConfig?: {
    /**
     * The network family to pass to useTokensData hook (e.g. "hedera")
     */
    networkFamily: string;
  };

  /**
   * Change Receive funds with this component (example: Hedera)
   */
  StepReceiveFunds?: React.ComponentType<ReceiveStepProps>;

  /**
   * When `true` — or when the function form returns `true` — the family owns the
   * on-device address confirmation lifecycle and the shared StepReceiveFunds will
   * not auto-trigger `confirmAddress`. The family is then responsible for invoking
   * the device verification itself when needed.
   *
   * The function form is evaluated during render and must not call React hooks:
   * the resolved family changes from one render to the next when the user switches
   * account, so the resolved feature flags are passed in rather than read with
   * `useFeature`.
   */
  useCustomConfirmAddress?: boolean | ((account: A, featureFlags: Features) => boolean);

  /**
   * Allow to add component below the confirmation address box on receive step
   */
  StepReceiveFundsPostAlert?: React.ComponentType<ReceiveStepProps>;

  /**
   * Replace the on-device confirmation animation at the bottom of the receive
   * step (e.g. Zcash confirming its transparent and shielded addresses at once).
   * The component owns its own gating (feature flags, currency checks) and
   * renders `fallback` — the standard animation — when it does not apply.
   */
  StepReceiveFundsDeviceAnimation?: React.ComponentType<
    ReceiveStepProps & { fallback: React.ReactNode }
  >;

  /**
   * Notices and support of the new receive address screen, where the family differs from the
   * defaults of `@features/flow-receive`.
   */
  receiveAddressConfig?: GetReceiveFamilyConfig<A>;

  /**
   * Replace Network fees row on Summary Step
   */
  StepSummaryNetworkFeesRow?: React.ComponentType<SummaryNetworkFeesRowProps<T>>;

  /**
   * Hide the amount and the total spent rows on Summary Step
   */
  hidesSummaryAmount?: (transaction: T) => boolean;

  /**
   * Allow to override the sender (From) address display on Summary Step
   */
  StepSummaryFromAddress?: React.ComponentType<{
    account: A | TokenAccount;
    parentAccount: A | null | undefined;
    transaction: T;
  }>;

  /**
   * Allow to override the recipient display in the To row on Summary Step
   */
  StepSummaryRecipientValue?: React.ComponentType<{
    account: A | TokenAccount;
    parentAccount: A | null | undefined;
    transaction: T;
  }>;

  /**
   * Allow to add specific component in Send modal below the recipient address
   */
  StepRecipientCustomAlert?: React.ComponentType<{ status: TS }>;

  /**
   * Allow to add specific component in Send modal at the end of Summary Step
   */
  StepSummaryAdditionalRows?: React.ComponentType<{
    account: A | TokenAccount;
    parentAccount: A | null | undefined;
    transaction: T;
    status: TS;
  }>;

  /**
   * Allow to add specific component in Send modal below the total spent block in Summary Step
   */
  StepSummaryPostAlert?: React.ComponentType;

  /**
   * It was for Hedera specifc, when we do not find any account it show a specific component
   */
  NoAssociatedAccounts?: React.ComponentType<{ t: TFunction }>;

  /**
   * The family's legacy scan opens its own onboarding modal, so Add Account stays on the legacy flow
   */
  legacyAddAccountOnly?: boolean;

  /**
   * Component banner before Account body header
   */
  StakeBanner?: React.ComponentType<{
    account: A;
  }>;

  /**
   * Component to display pending transfer proposals
   */
  PendingTransferProposals?: React.ComponentType<{
    account: A;
    parentAccount: A;
  }>;

  /**
   * Customize the way the explorer URL to a transaction is built
   */
  getTransactionExplorer?: (
    explorerView: ExplorerView | null | undefined,
    operation: Operation,
  ) => string | null | undefined;

  message?: {
    getMessageProperties: (message: AnyMessage) => Promise<MessageProperties | null>;
  };

  /**
   * Optional family-level handler to decide whether an operation can be edited
   * and provide modal config when it is supported.
   */
  handlesEditTransaction?: (_: {
    account: AccountLike;
    parentAccount: A | undefined;
    mainAccount: A;
    operation: O;
    bridge: ResolvedAccountBridge<T>;
    featureFlags: EditTransactionFeatureFlags;
  }) => EditTransactionModalConfig | null;

  /**
   * Component allowing to fully customize the add account flow in the drawer
   */
  ModularDrawerAddAccountFlowManager?: React.ComponentType<ModularDrawerAddAccountFlowManagerProps>;

  /**
   * The family's part of Add Account on the Device Intent executor, when it runs there.
   */
  addAccountFlow?: AddAccountFamilyFlow;

  /**
   * Modal opened by the `delegate` deeplink. A family without it ignores that deeplink.
   */
  delegateDeeplinkModal?: "MODAL_DELEGATE";

  /** Modal chunks to warm when this family loads, so the first open is instant. */
  modalsToPreload?: CoinModalKey[];
};

export type FieldComponentProps<
  A extends Account,
  T extends TransactionCommon,
  TS extends TransactionStatus,
> = {
  account: A | TokenAccount;
  parentAccount: A | undefined | null;
  transaction: T;
  status: TS;
  field: DeviceTransactionField;
};

export type IconType = {
  size: number;
  overrideColor: string;
  currency: TokenCurrency | CryptoCurrency;
};

export type ManageAction = {
  key: string;
  label: React.ReactNode;
  onClick: () => void;
  event?: string;
  eventProperties?: Record<string, unknown>;
  icon: React.ComponentType<IconType> | ((a: { size: number }) => React.ReactElement);
  disabled?: boolean;
  tooltip?: string;
  accountActionsTestId?: string;
};
