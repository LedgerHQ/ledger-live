import { act, waitFor } from "@testing-library/react";
import {
  makeTronHost,
  makeTronTestStore,
  renderHookSettled,
  testAccountUUID,
  testOpenExternal,
  tronTestWrapper,
} from "../__tests__/tronTestStore";
import { useAccountDetailDelegationsViewModel } from "./useAccountDetailDelegationsViewModel";

const ONE_TRX = "1000000";

type Resources = NonNullable<Parameters<typeof makeTronTestStore>[0]>["resources"];

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();

const votes = [
  { address: "sr-1", voteCount: 6 },
  { address: "sr-2", voteCount: 4 },
];

const renderViewModel = async (
  resources: Resources = {},
  hostOptions?: Parameters<typeof makeTronHost>[0],
) => {
  const { host, coinUIHost, navigate } = makeTronHost(hostOptions);
  const { result } = await renderHookSettled(
    () => useAccountDetailDelegationsViewModel(host, { accountUUID: testAccountUUID }),
    { wrapper: tronTestWrapper(makeTronTestStore({ resources }), coinUIHost) },
  );
  await waitFor(() => expect(result.current).not.toBeNull());
  const props = () => {
    if (!result.current) throw new Error("view model not ready");
    return result.current;
  };
  return { props, navigate };
};

const noVotes = { votes: [], tronPower: 0, unwithdrawnReward: "0" };
const voting = { votes, tronPower: 10, unwithdrawnReward: "0" };

describe("useAccountDetailDelegationsViewModel", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("rows", () => {
    it("lists the votes with their amount and share of the tron power", async () => {
      const { props } = await renderViewModel({
        ...voting,
        votes: [
          { address: "sr-1", voteCount: 6, name: "Ledger SR" },
          { address: "sr-2", voteCount: 4 },
        ],
      });

      expect(props().rows).toHaveLength(2);
      expect(props().rows[0]).toMatchObject({
        id: "sr-1",
        validator: { name: "Ledger SR" },
        cells: { amount: { value: "6", sensitive: true }, percentTP: { value: "60 %" } },
      });
    });

    it("falls back to the address when a vote has no name", async () => {
      const { props } = await renderViewModel(voting);

      expect(props().rows[1]?.validator.name).toBe("sr-2");
    });

    it("tells that the votes just started when the last vote is recent", async () => {
      const { props } = await renderViewModel({
        ...voting,
        lastVotedDate: new Date().toISOString(),
      });

      expect(props().rows[0]?.cells["duration"]?.value).toBe("Just started");
    });

    it("tells for how long the votes have been cast", async () => {
      const { props } = await renderViewModel({ ...voting, lastVotedDate: daysAgo(3) });

      expect(props().rows[0]?.cells["duration"]?.value).toBe("3 days");
    });

    it("shows no row when there is no tron power left to vote with", async () => {
      const { props } = await renderViewModel({ ...voting, tronPower: 0 });

      expect(props().rows).toEqual([]);
    });

    it("shows no row when nothing has been voted", async () => {
      const { props } = await renderViewModel({ ...noVotes, tronPower: 10 });

      expect(props().rows).toEqual([]);
    });
  });

  describe("header actions", () => {
    it("offers no action without votes and rewards", async () => {
      const { props } = await renderViewModel(noVotes);

      expect(props().headerActions).toEqual([]);
    });

    it("offers to manage the votes and to claim, with the reward amount, when rewards are available", async () => {
      const { props } = await renderViewModel({ ...voting, unwithdrawnReward: "2500000" });

      expect(props().headerActions).toEqual([
        expect.objectContaining({ id: "vote", label: "Manage votes" }),
        expect.objectContaining({
          id: "claim",
          label: "Claim 2.5 TRX",
          disabledReason: undefined,
        }),
      ]);
    });

    it("disables the claim action with a reason when there is nothing to claim", async () => {
      const { props } = await renderViewModel(voting);

      expect(props().headerActions?.find(action => action.id === "claim")).toMatchObject({
        label: "Claim rewards",
        disabledReason: "No rewards available",
      });
    });

    it("disables the claim action until the next reward date once rewards were withdrawn", async () => {
      const { props } = await renderViewModel({
        ...voting,
        unwithdrawnReward: ONE_TRX,
        lastWithdrawnRewardDate: new Date().toISOString(),
      });

      expect(props().headerActions?.find(action => action.id === "claim")?.disabledReason).toBe(
        "Rewards can be claimed tomorrow",
      );
    });

    it("enables the claim action again once the cooldown is over", async () => {
      const { props } = await renderViewModel({
        ...voting,
        unwithdrawnReward: ONE_TRX,
        lastWithdrawnRewardDate: daysAgo(2),
      });

      expect(
        props().headerActions?.find(action => action.id === "claim")?.disabledReason,
      ).toBeUndefined();
    });

    it("offers to claim even without votes when rewards are available", async () => {
      const { props } = await renderViewModel({ ...noVotes, unwithdrawnReward: ONE_TRX });

      expect(props().headerActions?.map(action => action.id)).toEqual(["claim"]);
    });
  });

  describe("footer", () => {
    const partlyVoted = {
      votes: [{ address: "sr-1", voteCount: 4 }],
      tronPower: 10,
      unwithdrawnReward: "0",
    };

    it("reminds the remaining votes when not all of them are cast", async () => {
      const { props } = await renderViewModel(partlyVoted);

      expect(props().footer).toMatchObject({
        title: "You still have 6 votes remaining",
        actionLabel: "Vote now",
        actionDisabled: false,
      });
    });

    it("disables the remaining votes action when earning is not offered", async () => {
      const { props } = await renderViewModel(partlyVoted, { canEarn: false });

      expect(props().footer?.actionDisabled).toBe(true);
    });

    it("masks the remaining votes when discreet mode is on", async () => {
      const { props } = await renderViewModel(partlyVoted, { discreet: true });

      expect(props().discreet).toBe(true);
      expect(props().footer?.title).toBe("You still have *** votes remaining");
    });

    it("has no footer once every vote is cast", async () => {
      const { props } = await renderViewModel(voting);

      expect(props().footer).toBeUndefined();
    });

    it("has no footer without votes", async () => {
      const { props } = await renderViewModel({ ...noVotes, tronPower: 10 });

      expect(props().footer).toBeUndefined();
    });
  });

  describe("empty state", () => {
    it("invites to earn rewards when there is no tron power", async () => {
      const { props } = await renderViewModel(noVotes);

      expect(props().emptyState).toMatchObject({
        description: "You can now earn rewards by freezing and voting.",
        actionLabel: "Earn rewards",
        actionDisabled: false,
      });
    });

    it("invites to cast votes when there is tron power but no vote", async () => {
      const { props } = await renderViewModel({ ...noVotes, tronPower: 10 });

      expect(props().emptyState).toMatchObject({
        description: expect.stringContaining("Cast your votes"),
        actionLabel: "Cast votes",
        actionDisabled: false,
      });
    });

    it("disables the action when earning is not offered", async () => {
      const { props } = await renderViewModel(noVotes, { canEarn: false });

      expect(props().emptyState?.actionDisabled).toBe(true);
    });
  });

  describe("interactions", () => {
    it("sends the user to the staking journey to manage the votes", async () => {
      const { props, navigate } = await renderViewModel(voting);

      act(() => props().onSelectHeaderAction("vote"));

      expect(navigate).toHaveBeenCalledWith({
        type: "earnProvider",
        accountUUID: testAccountUUID,
        yieldId: "tron-trx-native-staking",
        pendingAction: "REVOTE",
      });
    });

    it("sends the user to the staking journey to claim the rewards", async () => {
      const { props, navigate } = await renderViewModel({
        ...voting,
        unwithdrawnReward: ONE_TRX,
      });

      act(() => props().onSelectHeaderAction("claim"));

      expect(navigate).toHaveBeenCalledWith({
        type: "earnProvider",
        accountUUID: testAccountUUID,
        yieldId: "tron-trx-native-staking",
        pendingAction: "CLAIM_REWARDS",
      });
    });

    it("sends the user to the earn journey to cast the remaining votes", async () => {
      const { props, navigate } = await renderViewModel({ ...voting, tronPower: 20 });

      act(() => props().onSelectFooterAction?.());

      expect(navigate).toHaveBeenCalledWith({
        type: "earn",
        accountUUID: testAccountUUID,
        source: "Account",
      });
    });

    it("sends the user to the earn journey from the empty state", async () => {
      const { props, navigate } = await renderViewModel(noVotes);

      act(() => props().onStartDelegating());

      expect(navigate).toHaveBeenCalledWith({
        type: "earn",
        accountUUID: testAccountUUID,
        source: "Account",
      });
    });

    it("ignores an unknown header action", async () => {
      const { props, navigate } = await renderViewModel(voting);

      act(() => props().onSelectHeaderAction("unknown"));

      expect(navigate).not.toHaveBeenCalled();
    });

    it("opens the explorer on the address of the validator", async () => {
      const { props } = await renderViewModel(voting);

      props().onOpenValidator?.("sr-1");

      expect(testOpenExternal).toHaveBeenCalledWith("https://tronscan.org/#/address/sr-1");
    });

    it("opens the Tron staking page from the learn more link", async () => {
      const { props } = await renderViewModel(voting);

      props().onLearnMore?.();

      expect(testOpenExternal).toHaveBeenCalledWith(
        expect.stringContaining("ledger.com/staking/staking-tron"),
      );
    });

    it("keeps the row callback inert", async () => {
      const { props } = await renderViewModel(voting);

      expect(props().onSelectRowAction("sr-1", "any")).toBeUndefined();
    });
  });

  it("returns nothing while the resources are not read yet", async () => {
    const { host, coinUIHost } = makeTronHost();
    const { result } = await renderHookSettled(
      () => useAccountDetailDelegationsViewModel(host, { accountUUID: testAccountUUID }),
      { wrapper: tronTestWrapper(undefined, coinUIHost) },
    );

    expect(result.current).toBeNull();
  });
});
