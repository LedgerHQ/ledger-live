import AccountSubHeader from "./AccountSubHeader";
import StepReceiveFunds from "./StepReceiveFunds";
import SendRecipientFields from "./SendRecipientFields";
import operationDetails from "./operationDetails";
import { ConcordiumFamily } from "./types";
import concordiumAccountGate from "@ledgerhq/live-common/families/concordium/accountGate";

const family: ConcordiumFamily = {
  AccountSubHeader,
  StepReceiveFunds,
  sendRecipientFields: SendRecipientFields,
  operationDetails,
  useCustomConfirmAddress: true,
  addAccountFlow: {
    onboarding: { modal: "MODAL_CONCORDIUM_ONBOARD_ACCOUNT", gate: concordiumAccountGate },
  },
  modalsToPreload: ["MODAL_CONCORDIUM_ONBOARD_ACCOUNT"],
};

export default family;
