import AccountBodyHeader from "./AccountBodyHeader";
import AccountDialogs from "./AccountDialogs";
import AccountDetailDelegations from "./AccountDetailDelegations";
import AccountDetailBalanceSummary from "./AccountDetailBalanceSummary";
import sendRecipientFields from "./SendRecipientFields";
import AccountBalanceSummaryFooter from "./AccountBalanceSummaryFooter";
import accountHeaderManageActions from "./AccountHeaderManageActions";
import { receiveAddressConfig } from "./receiveAddressConfig";
import operationDetails from "./operationDetails";
import { CardanoFamily } from "./types";

const family: CardanoFamily = {
  operationDetails,
  AccountBodyHeader,
  AccountDetailDelegations,
  AccountDialog: AccountDialogs,
  AccountDetailBalanceSummary,
  sendRecipientFields,
  AccountBalanceSummaryFooter,
  accountHeaderManageActions,
  receiveAddressConfig,
  modalsToPreload: [
    "MODAL_CARDANO_DELEGATE",
    "MODAL_CARDANO_UNDELEGATE",
    "MODAL_CARDANO_REWARDS_INFO",
    "MODAL_CARDANO_UNDELEGATE_SELF_TX_INFO",
  ],
};

export default family;
