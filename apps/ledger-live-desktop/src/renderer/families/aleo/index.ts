import AccountBalanceSummaryFooter from "./AccountBalanceSummaryFooter";
import AccountBodyHeader from "./AccountBodyHeader";
import ModularDrawerAddAccountFlowManager from "./ModularDrawerAddAccountFlowManager";
import { ViewKeyWarning } from "./AddAccountDrawer/ViewKeyWarning";
import accountHeaderManageActions from "./AccountHeaderManageActions";
import createSendSteps from "./createSendSteps";
import SendBalanceTypeSync from "./SendBalanceTypeSync/SendBalanceTypeSync";
import StepSummaryFromAddress from "./modals/send/steps/StepSummaryFromAddress";
import StepSummaryPostAlert from "./modals/send/steps/StepSummaryPostAlert";
import StepSummaryAdditionalRows from "./modals/send/steps/StepSummaryAdditionalRows";
import StepSummaryRecipientValue from "./modals/send/steps/StepSummaryRecipientValue";
import operationDetails from "./operationDetails";
import SendAmountFooterRow from "./SendAmountFooterRow";
import transactionConfirmFields from "./TransactionConfirmFields";
import type { AleoFamily } from "./types";

const family: AleoFamily = {
  AccountBalanceSummaryFooter,
  AccountBodyHeader,
  ModularDrawerAddAccountFlowManager,
  addAccountFlow: {
    ConnectedIntro: ViewKeyWarning,
    continueVariant: "share-view-key",
  },
  accountHeaderManageActions,
  createSendSteps,
  operationDetails,
  transactionConfirmFields,
  StepSummaryFromAddress,
  StepSummaryRecipientValue,
  StepSummaryPostAlert,
  StepSummaryAdditionalRows,
  SendBalanceTypeSync,
  SendAmountFooterRow,
  modalsToPreload: [
    "MODAL_ALEO_SELF_TRANSFER",
    "MODAL_ALEO_BOND_PUBLIC",
    "MODAL_ALEO_MANAGE",
    "MODAL_ALEO_UNBOND",
    "MODAL_ALEO_CLAIM_UNBOND",
  ],
};

export default family;
