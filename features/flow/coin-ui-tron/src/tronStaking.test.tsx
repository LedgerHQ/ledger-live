import { setTrackingSource, track } from "@shared/analytics";
import {
  makeTronHost,
  renderHookSettled,
  testAccountUUID,
  tronTestWrapper,
} from "./__tests__/tronTestStore";
import { useDelegateTron, useOpenTronStaking } from "./tronStaking";

jest.mock("@shared/analytics", () => ({ track: jest.fn(), setTrackingSource: jest.fn() }));

const stakekitTrack = (button: string) => ({
  flow: "stake",
  delegation: "stake",
  page: "Page Account",
  button,
  provider: "Stakekit",
  currency: "TRX",
});

const setup = async <T,>(useHook: () => T) => {
  const { coinUIHost, navigate } = makeTronHost();
  const { result } = await renderHookSettled(useHook, {
    wrapper: tronTestWrapper(undefined, coinUIHost),
  });
  return { open: result.current, navigate };
};

describe("useOpenTronStaking", () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    ["vote", "REVOTE", "manage votes"],
    ["claim", "CLAIM_REWARDS", "claim rewards"],
  ] as const)(
    "opens stakekit for the %s intent and tracks it",
    async (intent, pendingAction, button) => {
      const { open, navigate } = await setup(useOpenTronStaking);

      open(testAccountUUID, intent);

      expect(track).toHaveBeenCalledWith("button_clicked2", stakekitTrack(button));
      expect(navigate).toHaveBeenCalledWith({
        type: "earnProvider",
        accountUUID: testAccountUUID,
        yieldId: "tron-trx-native-staking",
        pendingAction,
      });
    },
  );

  it("starts the earn journey of the account for the stake intent", async () => {
    const { open, navigate } = await setup(useOpenTronStaking);

    open(testAccountUUID, "stake");

    expect(setTrackingSource).toHaveBeenCalledWith("Account");
    expect(track).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith({
      type: "earn",
      accountUUID: testAccountUUID,
      source: "Account",
    });
  });
});

describe("useDelegateTron", () => {
  beforeEach(() => jest.clearAllMocks());

  it("delegates straight to the stakekit native staking and tracks it", async () => {
    const { open, navigate } = await setup(useDelegateTron);

    open(testAccountUUID);

    expect(track).toHaveBeenCalledWith("button_clicked2", stakekitTrack("delegate"));
    expect(navigate).toHaveBeenCalledWith({
      type: "earnProvider",
      accountUUID: testAccountUUID,
      yieldId: "tron-trx-native-staking",
    });
  });
});
