import operationDetails from "./operationDetails";
import tokenList from "./TokenList";
import addAssetAction from "./addAssetAction";
import getMemoValue from "./getMemoValue";
import { AlgorandFamily } from "./types";

const family: AlgorandFamily = {
  operationDetails,
  tokenList,
  addAssetAction,
  receiveGateAction: addAssetAction,
  modalsToPreload: ["MODAL_ALGORAND_OPT_IN"],
  getMemoValue,
};

export default family;
