import type { CoinUIAction } from "./action";
import type { CoinUI } from "./coinUI";
import { mockFullCoinUI } from "./coinUI.mock";

describe("CoinUI contract", () => {
  it("accepts a coin UI filling every slot of every surface", () => {
    const coinUI: CoinUI = mockFullCoinUI();

    expect(Object.keys(coinUI)).toEqual(["accountDetail", "accountActions", "receive"]);
    expect(Object.keys(coinUI.accountDetail ?? {})).toHaveLength(7);
  });

  it("accepts an action carrying the analytics event of its press", () => {
    const action: CoinUIAction = {
      id: "Stake",
      label: "Stake",
      tracking: { event: "button_clicked2", properties: { button: "stake" } },
      onPress: jest.fn(),
    };

    expect(action.tracking?.event).toBe("button_clicked2");
  });

  it("accepts an empty coin UI", () => {
    const coinUI: CoinUI = {};

    expect(coinUI).toEqual({});
  });
});
