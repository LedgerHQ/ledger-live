import type {
  HederaGenericTransaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/hedera/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";

import { ScreenName } from "~/const";

export type HederaAssociateTokenFlowParamList = {
  [ScreenName.HederaAssociateTokenSelectToken]: {
    accountId: AnyAccountId;
  };
  [ScreenName.HederaAssociateTokenSummary]: {
    accountId: AnyAccountId;
    token: TokenCurrency;
  };
  [ScreenName.HederaAssociateTokenSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction?: HederaGenericTransaction;
    status?: TransactionStatus;
  };
  [ScreenName.HederaAssociateTokenConnectDevice]: {
    device: Device;
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: HederaGenericTransaction;
    status: TransactionStatus;
    appName?: string;
    selectDeviceLink?: boolean;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
    analyticsPropertyFlow?: string;
    forceSelectDevice?: boolean;
  };
  [ScreenName.HederaAssociateTokenValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: HederaGenericTransaction;
    error: Error;
  };
  [ScreenName.HederaAssociateTokenValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: HederaGenericTransaction;
    result: Operation;
  };
};
