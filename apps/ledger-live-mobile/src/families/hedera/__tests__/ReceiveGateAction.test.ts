import { AccountIdSchema } from "@domain/entity-account";
import type { ParamListBase } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { NavigatorName, ScreenName } from "~/const";
import receiveGateAction from "../ReceiveGateAction";
import { htsToken } from "../__mocks__/currency.mock";

const accountId = AccountIdSchema.parse("hedera-1");
const navigate = jest.fn();
const navigation = { navigate } as unknown as NativeStackNavigationProp<ParamListBase>;

describe("hedera ReceiveGateAction", () => {
  beforeEach(() => navigate.mockClear());

  it("opens the association summary of the token the receive screen asks for", () => {
    receiveGateAction({ navigation, accountId, token: htsToken });

    expect(navigate).toHaveBeenCalledWith(NavigatorName.HederaAssociateTokenFlow, {
      screen: ScreenName.HederaAssociateTokenSummary,
      params: { accountId, token: htsToken },
    });
  });

  it("opens the token selection without a token", () => {
    receiveGateAction({ navigation, accountId });

    expect(navigate).toHaveBeenCalledWith(NavigatorName.HederaAssociateTokenFlow, {
      screen: ScreenName.HederaAssociateTokenSelectToken,
      params: { accountId },
    });
  });
});
