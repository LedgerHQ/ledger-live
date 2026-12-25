import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type {
  Transaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/internet_computer/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ParamListBase, RouteProp } from "@react-navigation/native";
import { ScreenName } from "~/const";

/**
 * Creating a neuron is a ledger transfer to a governance subaccount, so this flow is shaped like a
 * send: pick an amount, sign, done. There is no validator to choose — prepareTransaction derives
 * the recipient — which is why there is no selection screen between Started and Amount.
 */
export type InternetComputerStakingFlowParamList = {
  [ScreenName.InternetComputerStakingStarted]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.InternetComputerStakingAmount]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    status?: TransactionStatus;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.InternetComputerStakingSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    status?: TransactionStatus;
    device?: Device;
    // ConnectDevice sends the user back here with this set, so the last-connected device is not
    // auto-selected again.
    forceSelectDevice?: boolean;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.InternetComputerStakingConnectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    status?: TransactionStatus;
    device: Device;
    appName?: string;
    analyticsPropertyFlow?: string;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.InternetComputerStakingValidationSuccess]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    result: Operation;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
  [ScreenName.InternetComputerStakingValidationError]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    error: Error;
    // Whether the device produced a signature: a request that was never sent is always safe to retry.
    signed?: boolean;
    source?: RouteProp<ParamListBase, ScreenName>;
  };
};
