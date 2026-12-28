import type { ReceiveGateAction } from "../types";
import addAssetAction from "./AddAssetAction";

const receiveGateAction: ReceiveGateAction = ({ navigation, accountId }) =>
  addAssetAction(navigation, accountId);

export default receiveGateAction;
