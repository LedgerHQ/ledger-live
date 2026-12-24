import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { SignedOperation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

type SharedParams = {
  accountId: AnyAccountId;
  transaction: string;
  parentId?: AccountId;
  broadcast?: boolean;
  appName?: string;
  dependencies?: string[];
  manifestId?: string;
  manifestName?: string;
  onSuccess: (signedOperation: SignedOperation) => void;
  onError: (err: Error) => void;
};

export type SignRawTransactionNavigatorParamList = {
  [ScreenName.SignRawTransactionSelectDevice]: {
    forceSelectDevice?: boolean;
  } & SharedParams;
  [ScreenName.SignRawTransactionConnectDevice]: {
    device: Device;
  } & SharedParams;
  [ScreenName.SignRawTransactionValidationError]: {
    error?: Error;
  } & SharedParams;
};
