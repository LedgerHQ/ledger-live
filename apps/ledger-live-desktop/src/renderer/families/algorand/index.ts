import { openModal } from "~/renderer/actions/modals";
import operationDetails from "./operationDetails";
import tokenList from "./TokenList";
import addAssetAction from "./addAssetAction";
import { AlgorandFamily } from "./types";

const family: AlgorandFamily = {
  operationDetails,
  tokenList,
  addAssetAction,
  receiveGateAction: ({ accountId, dispatch }) =>
    dispatch(openModal("MODAL_ALGORAND_OPT_IN", { accountId })),
  modalsToPreload: ["MODAL_ALGORAND_OPT_IN"],
};

export default family;
