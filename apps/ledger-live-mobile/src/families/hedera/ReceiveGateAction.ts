import { NavigatorName, ScreenName } from "~/const";
import type { ReceiveGateAction } from "../types";

const receiveGateAction: ReceiveGateAction = ({ navigation, accountId, token }) => {
  navigation.navigate(
    NavigatorName.HederaAssociateTokenFlow,
    token
      ? { screen: ScreenName.HederaAssociateTokenSummary, params: { accountId, token } }
      : { screen: ScreenName.HederaAssociateTokenSelectToken, params: { accountId } },
  );
};

export default receiveGateAction;
