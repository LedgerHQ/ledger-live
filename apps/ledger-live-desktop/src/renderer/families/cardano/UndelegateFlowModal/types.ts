import { TFunction } from "i18next";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { Step } from "~/renderer/components/Stepper";
import { Operation } from "@ledgerhq/types-live";
import type {
  DeregistrationKind,
  UndelegationPreparation,
} from "@ledgerhq/live-common/families/cardano/drep";
import type { ClaimRejectionSyncStatus } from "@ledgerhq/live-common/families/cardano/react";
import {
  CardanoAccount,
  Transaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/cardano/types";

export type StepId = "validator" | "summary" | "connectDevice" | "confirmation";

export type UndelegateVariant = "prepare" | "execute";

export type FlowKind = DeregistrationKind | "claimRewards";

export type StepProps = {
  t: TFunction;
  transitionTo: (a: string) => void;
  device: Device | undefined | null;
  account: CardanoAccount | undefined | null;
  onRetry: (a: void) => void;
  onClose: () => void;
  openModal: (key: string, config?: unknown) => void;
  optimisticOperation: Operation;
  error: Error;
  signed: boolean;
  transaction: Transaction | undefined | null;
  status: TransactionStatus;
  onChangeTransaction: (a: Transaction) => void;
  onUpdateTransaction: (a: (a: Transaction) => Transaction) => void;
  onTransactionError: (a: Error) => void;
  onOperationBroadcasted: (a: Operation) => void;
  setSigned: (a: boolean) => void;
  bridgePending: boolean;
  variant: UndelegateVariant;
  kind: FlowKind;
  preparation: UndelegationPreparation;
  onPrepareUndelegation?: () => void;
  /** Set once the network rejected a claim. */
  claimSync?: { status: ClaimRejectionSyncStatus; retry: () => void };
};

export type St = Step<StepId, StepProps>;
