import { AccountIdSchema } from "@domain/entity-account";
import type { ParamListBase } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { NavigatorName, ScreenName } from "~/const";
import receiveGateAction from "../ReceiveGateAction";
import { xrpIouToken } from "../__mocks__/currency.mock";

const accountId = AccountIdSchema.parse("xrp-1");
const navigate = jest.fn();
const navigation = { navigate } as unknown as NativeStackNavigationProp<ParamListBase>;

describe("xrp ReceiveGateAction", () => {
  beforeEach(() => navigate.mockClear());

  it("adds the token the receive screen asks for", () => {
    receiveGateAction({ navigation, accountId, token: xrpIouToken });

    expect(navigate).toHaveBeenCalledWith(NavigatorName.XrpAddTokenFlow, {
      screen: ScreenName.XrpAddTokenReview,
      params: { accountId, token: xrpIouToken },
    });
  });

  it("opens the token selection without a token", () => {
    receiveGateAction({ navigation, accountId });

    expect(navigate).toHaveBeenCalledWith(ScreenName.XrpAddTokenSelectToken, {
      accountId,
    });
  });
});
