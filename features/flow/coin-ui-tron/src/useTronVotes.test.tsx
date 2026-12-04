import { waitFor } from "@testing-library/react";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import {
  makeTronHost,
  makeTronTestStore,
  renderHookSettled,
  testAccountUUID,
  tronTestWrapper,
} from "./__tests__/tronTestStore";
import { useTronVotes } from "./useTronVotes";

const votes = [
  { address: "sr-1", voteCount: 6, name: "Ledger SR" },
  { address: "sr-2", voteCount: 4 },
];

const renderVotes = (
  reads: Parameters<typeof makeTronTestStore>[0],
  hostOptions?: Parameters<typeof makeTronHost>[0],
) => {
  const { host, coinUIHost } = makeTronHost(hostOptions);
  return renderHookSettled(() => useTronVotes(host, { accountUUID: testAccountUUID }), {
    wrapper: tronTestWrapper(makeTronTestStore(reads), coinUIHost),
  });
};

describe("useTronVotes", () => {
  it("lists the votes with the name and the explorer of their Super Representative", async () => {
    const { result } = await renderVotes(
      { resources: { votes, tronPower: 10 } },
      { superRepresentatives: [{ address: "sr-1", rank: 0 }] },
    );

    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current?.votes).toEqual([
      {
        address: "sr-1",
        name: "Ledger SR",
        voteCount: 6,
        isSR: true,
        explorerUrl: "https://tronscan.org/#/address/sr-1",
      },
      {
        address: "sr-2",
        name: null,
        voteCount: 4,
        isSR: false,
        explorerUrl: "https://tronscan.org/#/address/sr-2",
      },
    ]);
  });

  it("sums the votes used and tells the tron power", async () => {
    const { result } = await renderVotes({ resources: { votes, tronPower: 12 } });

    await waitFor(() =>
      expect(result.current).toMatchObject({ tronPower: 12, totalVotesUsed: 10 }),
    );
  });

  it("formats the pending reward and tells there is one", async () => {
    const { result } = await renderVotes({ resources: { unwithdrawnReward: "2500000" } });

    await waitFor(() =>
      expect(result.current).toMatchObject({ unwithdrawnReward: "2.5 TRX", hasRewards: true }),
    );
  });

  it("tells there is no reward when nothing is pending", async () => {
    const { result } = await renderVotes({ resources: { unwithdrawnReward: "0" } });

    await waitFor(() => expect(result.current?.hasRewards).toBe(false));
  });

  it("tells for how many days the votes have been cast", async () => {
    const lastVotedDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const { result } = await renderVotes({ resources: { lastVotedDate } });

    await waitFor(() => expect(result.current?.durationDays).toBe(3));
  });

  it("tells 0 days when the account never voted", async () => {
    const { result } = await renderVotes({ resources: {} });

    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current?.durationDays).toBe(0);
  });

  it("tells when rewards can be claimed again after a claim", async () => {
    const lastWithdrawnRewardDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { result } = await renderVotes({ resources: { lastWithdrawnRewardDate } });

    await waitFor(() => expect(result.current?.nextRewardDate).toBeInstanceOf(Date));
  });

  it("has no next reward date once the cooldown is over", async () => {
    const lastWithdrawnRewardDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    const { result } = await renderVotes({ resources: { lastWithdrawnRewardDate } });

    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current?.nextRewardDate).toBeUndefined();
  });

  it("masks the reward when discreet", async () => {
    const { result } = await renderVotes({ resources: {} }, { discreet: true });

    await waitFor(() => expect(result.current?.unwithdrawnReward).toBe("***"));
  });

  it("returns nothing while the resources are not read yet", async () => {
    expect((await renderVotes({})).result.current).toBeNull();
  });

  it("returns nothing on a token", async () => {
    const { host, coinUIHost } = makeTronHost();
    const tokenId = CryptoOrTokenCurrencyIdSchema.parse(
      "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t",
    );
    const { result } = await renderHookSettled(
      () => useTronVotes(host, { accountUUID: testAccountUUID, tokenId }),
      { wrapper: tronTestWrapper(makeTronTestStore({ resources: {} }), coinUIHost) },
    );

    expect(result.current).toBeNull();
  });
});
