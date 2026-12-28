import { AccountIdSchema } from "@domain/entity-account";
import type { ParamListBase } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { NavigatorName, ScreenName } from "~/const";
import receiveGateAction from "../ReceiveGateAction";

const accountId = AccountIdSchema.parse("stellar-1");
const navigate = jest.fn();
const navigation = { navigate } as unknown as NativeStackNavigationProp<ParamListBase>;

describe("stellar ReceiveGateAction", () => {
  it("opens the add asset selection of the account", () => {
    receiveGateAction({ navigation, accountId });

    expect(navigate).toHaveBeenCalledWith(NavigatorName.StellarAddAssetFlow, {
      screen: ScreenName.StellarAddAssetSelectAsset,
      params: { accountId },
    });
  });
});
