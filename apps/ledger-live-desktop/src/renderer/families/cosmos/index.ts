import AccountBalanceSummaryFooter from "./AccountBalanceSummaryFooter";
import AccountBodyHeader from "./AccountBodyHeader";
import AccountDetailBalanceSummary from "./AccountDetailBalanceSummary";
import AccountDetailDelegations from "./AccountDetailDelegations";
import accountHeaderManageActions from "./AccountHeaderManageActions";
import getMemoValue from "./getMemoValue";
import sendRecipientFields from "./SendRecipientFields";
import transactionConfirmFields from "./TransactionConfirmFields";
import operationDetails from "./operationDetails";
import { CosmosFamily } from "./types";

const family: CosmosFamily = {
  operationDetails,
  accountHeaderManageActions,
  transactionConfirmFields,
  AccountBodyHeader,
  AccountDetailDelegations,
  sendRecipientFields,
  AccountBalanceSummaryFooter,
  AccountDetailBalanceSummary,
  getMemoValue,
  modalsToPreload: [
    "MODAL_COSMOS_DELEGATE",
    "MODAL_COSMOS_REWARDS_INFO",
    "MODAL_COSMOS_CLAIM_REWARDS",
    "MODAL_COSMOS_REDELEGATE",
    "MODAL_COSMOS_UNDELEGATE",
  ],
};

export default family;
