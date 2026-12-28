import { openModal } from "~/renderer/actions/modals";
import {
  getTransactionExplorer,
  sendRecipientCanNext,
} from "@ledgerhq/live-common/families/hedera/utils";
import AccountBalanceSummaryFooter from "./AccountBalanceSummaryFooter";
import accountHeaderManageActions from "./AccountHeaderManageActions";
import AccountBodyHeader from "./AccountBodyHeader";
import NoAssociatedAccounts from "./NoAssociatedAccounts";
import sendRecipientFields from "./SendRecipientFields";
import StepReceiveAccountCustomAlert from "./StepReceiveAccountCustomAlert";
import StepRecipientCustomAlert from "./StepRecipientCustomAlert";
import StepReceiveFunds from "./StepReceiveFunds";
import { HederaFamily } from "./types";
import tokenList from "./TokenList";
import addAssetAction from "./addAssetAction";
import operationDetails from "./OperationDetails";
import { receiveAddressConfig } from "./receiveAddressConfig";

const family: HederaFamily = {
  sendRecipientFields,
  tokenList,
  addAssetAction,
  receiveGateAction: ({ accountId, dispatch }) =>
    dispatch(
      openModal("MODAL_HEDERA_RECEIVE_WITH_ASSOCIATION", { accountId, receiveTokenMode: true }),
    ),
  receiveAddressConfig,
  operationDetails,
  AccountBodyHeader,
  AccountBalanceSummaryFooter,
  accountHeaderManageActions,
  StepReceiveAccountCustomAlert,
  StepReceiveFunds,
  StepRecipientCustomAlert,
  NoAssociatedAccounts,
  legacyAddAccountOnly: true,
  getTransactionExplorer,
  sendRecipientCanNext,
  receiveTokensConfig: {
    networkFamily: "hedera",
  },
  modalsToPreload: [
    "MODAL_HEDERA_RECEIVE_WITH_ASSOCIATION",
    "MODAL_HEDERA_DELEGATION",
    "MODAL_HEDERA_UNDELEGATION",
    "MODAL_HEDERA_REDELEGATION",
    "MODAL_HEDERA_CLAIM_REWARDS",
  ],
};

export default family;
