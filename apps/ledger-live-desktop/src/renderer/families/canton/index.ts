import operationDetails from "./operationDetails";
import sendRecipientFields from "./SendRecipientFields";
import StepReceiveFunds from "./StepReceiveFunds";
import TooManyUtxosModal from "./TooManyUtxosModal";
import { CantonFamily } from "./types";
import PendingTransferProposals from "./PendingTransferProposals";
import AccountBalanceSummaryFooter from "./AccountBalanceSummaryFooter";
import StepSummaryAdditionalRows from "./StepSummaryAdditionalRows";
import ModularDrawerAddAccountFlowManager from "./ModularDrawerAddAccountFlowManager";
import CantonAddAccountIntro from "./AddAccountDrawer/CantonAddAccountIntro";
import CantonOnboard from "./AddAccountDrawer/CantonOnboard";
import cantonAccountGate from "@ledgerhq/live-common/families/canton/accountGate";

const family: CantonFamily = {
  operationDetails,
  sendRecipientFields,
  StepReceiveFunds,
  TooManyUtxosModal,
  PendingTransferProposals,
  AccountBalanceSummaryFooter,
  StepSummaryAdditionalRows,
  ModularDrawerAddAccountFlowManager,
  addAccountFlow: {
    Intro: CantonAddAccountIntro,
    onboarding: { Step: CantonOnboard, gate: cantonAccountGate },
  },
  modalsToPreload: [
    "MODAL_CANTON_ONBOARD_ACCOUNT",
    "MODAL_CANTON_TOO_MANY_UTXOS",
    "MODAL_CANTON_TERMS",
  ],
};

export default family;
