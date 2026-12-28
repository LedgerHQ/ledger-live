import type { ReceiveGateAction } from "../types";
import { navigateToAddToken } from "./utils";

const receiveGateAction: ReceiveGateAction = ({ navigation, accountId, token }) =>
  navigateToAddToken(navigation, accountId, token);

export default receiveGateAction;
