import { AccountIdSchema } from "@domain/entity-account";
import type { ParamListBase } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { NavigatorName, ScreenName } from "~/const";
import receiveGateAction from "../ReceiveGateAction";

const accountId = AccountIdSchema.parse("algorand-1");
const navigate = jest.fn();
const navigation = { navigate } as unknown as NativeStackNavigationProp<ParamListBase>;

describe("algorand ReceiveGateAction", () => {
  it("opens the opt-in token selection of the account", () => {
    receiveGateAction({ navigation, accountId });

    expect(navigate).toHaveBeenCalledWith(NavigatorName.AlgorandOptInFlow, {
      screen: ScreenName.AlgorandOptInSelectToken,
      params: { accountId },
    });
  });
});
