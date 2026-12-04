import type {
  Transaction,
  TransactionStatus,
  TronOperation,
} from "@ledgerhq/live-common/families/tron/types";
import type { LLDCoinUIFamily } from "../types";
import { fromCoinUI } from "../coinUI/coinUIGlue";
import { toLegacyFamily } from "../coinUI/toLegacyFamily";
import operationDetails from "./operationDetails";
import transactionConfirmFields from "./TransactionConfirmFields";
import AccountBodyHeader from "./AccountBodyHeader";
import AccountBalanceSummaryFooter from "./AccountBalanceSummaryFooter";
import StepReceiveFundsPostAlert from "./StepReceiveFundsPostAlert";
import { tronUI } from "./tronUI";

const family: LLDCoinUIFamily<Transaction, TransactionStatus, TronOperation> = {
  operationDetails,
  transactionConfirmFields,
  AccountBodyHeader,
  AccountBalanceSummaryFooter: fromCoinUI(AccountBalanceSummaryFooter),
  StepReceiveFundsPostAlert,
  ...toLegacyFamily(tronUI),
};

export default family;
