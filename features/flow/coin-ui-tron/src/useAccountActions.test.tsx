import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { track } from "@shared/analytics";
import {
  makeTronHost,
  renderHookSettled,
  testAccountUUID,
  tronTestWrapper,
} from "./__tests__/tronTestStore";
import { useAccountActions } from "./useAccountActions";

jest.mock("@shared/analytics", () => ({ track: jest.fn(), setTrackingSource: jest.fn() }));

const tokenId = CryptoOrTokenCurrencyIdSchema.parse(
  "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t",
);

const renderActions = async (props: Parameters<typeof useAccountActions>[0]) => {
  const { coinUIHost, navigate } = makeTronHost();
  const { result } = await renderHookSettled(() => useAccountActions(props), {
    wrapper: tronTestWrapper(undefined, coinUIHost),
  });
  return { actions: result.current, navigate };
};

describe("Tron useAccountActions", () => {
  beforeEach(() => jest.clearAllMocks());

  it("offers the stake action with the earn wording of the app", async () => {
    const { actions } = await renderActions({ accountUUID: testAccountUUID });

    expect(actions).toEqual([
      expect.objectContaining({
        id: "Stake",
        label: "Earn",
        testID: "stake-button",
        tracking: { event: "button_clicked2", properties: { button: "stake" } },
      }),
    ]);
  });

  it("delegates to stakekit when the stake action is pressed", async () => {
    const { actions, navigate } = await renderActions({ accountUUID: testAccountUUID });

    actions[0]?.onPress();

    expect(track).toHaveBeenCalledWith(
      "button_clicked2",
      expect.objectContaining({ button: "delegate" }),
    );
    expect(navigate).toHaveBeenCalledWith({
      type: "earnProvider",
      accountUUID: testAccountUUID,
      yieldId: "tron-trx-native-staking",
    });
  });

  it("offers nothing on a token", async () => {
    expect((await renderActions({ accountUUID: testAccountUUID, tokenId })).actions).toEqual([]);
  });

  it("offers nothing until the account is known", async () => {
    expect((await renderActions(undefined)).actions).toEqual([]);
  });
});
