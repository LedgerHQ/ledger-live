import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { nativeWording } from "../__tests__/nativeWording";
import {
  makeTronHost,
  makeTronTestStore,
  testAccountUUID,
  testOpenExternal,
  tronTestWrapper,
} from "../__tests__/tronTestStore";
import { createAccountDetailDelegations } from "./createAccountDetailDelegations";

const DAY_MS = 24 * 60 * 60 * 1000;
const ONE_TRX = 1_000_000;

const votes = [
  { address: "sr-1", voteCount: 6, name: "Ledger SR" },
  { address: "sr-2", voteCount: 4 },
];

type Reads = Parameters<typeof makeTronTestStore>[0];
type Resources = NonNullable<NonNullable<Reads>["resources"]>;

const noStaking: Resources = { votes: [], tronPower: 0, unwithdrawnReward: "0" };

const votingResources = (resources: Resources = {}): Resources => ({
  ...noStaking,
  votes,
  tronPower: 10,
  ...resources,
});

const renderDelegations = (
  { balance = { balance: "0", spendableBalance: "0" }, resources = noStaking }: Reads = {},
  hostOptions: Parameters<typeof makeTronHost>[0] = {},
) => {
  const { host, coinUIHost, navigate } = makeTronHost(hostOptions);
  const Slot = createAccountDetailDelegations(host);
  render(<Slot accountUUID={testAccountUUID} />, {
    wrapper: tronTestWrapper(makeTronTestStore({ balance, resources }), coinUIHost, nativeWording),
  });
  return { navigate };
};

const freezable = { balance: String(2 * ONE_TRX), spendableBalance: String(2 * ONE_TRX) };

describe("Tron AccountDetailDelegations on native", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("visibility", () => {
    it("renders nothing without votes, rewards or balance to freeze", async () => {
      renderDelegations({ resources: noStaking });

      await act(async () => undefined);

      expect(screen.queryByTestId("account-detail-tron-votes")).toBeNull();
    });

    it("renders the empty state when there is a balance to freeze", async () => {
      renderDelegations({ balance: freezable, resources: noStaking });

      expect(await screen.findByTestId("account-detail-tron-votes")).toBeTruthy();
      expect(screen.getByText("You can now earn rewards by freezing and voting.")).toBeTruthy();
    });

    it("renders the rewards when there is something to claim", async () => {
      renderDelegations({ resources: { ...noStaking, unwithdrawnReward: String(ONE_TRX) } });

      expect(await screen.findByText("Claim")).toBeTruthy();
    });

    it("renders nothing on a token", async () => {
      const tokenId = CryptoOrTokenCurrencyIdSchema.parse(
        "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t",
      );
      const Slot = createAccountDetailDelegations(makeTronHost().host);

      render(<Slot accountUUID={testAccountUUID} tokenId={tokenId} />, {
        wrapper: tronTestWrapper(
          makeTronTestStore({ balance: freezable, resources: noStaking }),
          makeTronHost().coinUIHost,
          nativeWording,
        ),
      });
      await act(async () => undefined);

      expect(screen.queryByTestId("account-detail-tron-votes")).toBeNull();
    });
  });

  describe("rows and title", () => {
    it("counts the votes in the title and lists them with their amount", async () => {
      renderDelegations({ balance: freezable, resources: votingResources() });

      expect(await screen.findByText("Votes (2)")).toBeTruthy();
      expect(screen.getByText("Ledger SR")).toBeTruthy();
      expect(screen.getByText("sr-2")).toBeTruthy();
    });

    it("shows the vote age next to the representatives", async () => {
      renderDelegations({
        balance: freezable,
        resources: votingResources({
          lastVotedDate: new Date(Date.now() - 3 * DAY_MS).toISOString(),
        }),
      });

      expect(await screen.findAllByText("3 days ago")).toHaveLength(2);
    });

    it("titles the votes once there is tron power but no vote", async () => {
      renderDelegations({ balance: freezable, resources: { ...noStaking, tronPower: 10 } });

      expect(await screen.findByText("Votes")).toBeTruthy();
      expect(screen.getByText("Vote")).toBeTruthy();
    });

    it("introduces freezing when there is no tron power", async () => {
      renderDelegations({ balance: freezable, resources: noStaking });

      expect(await screen.findAllByText("Earn rewards")).toHaveLength(2);
    });
  });

  describe("footer", () => {
    it("reminds that some votes remain when not all of them are cast", async () => {
      renderDelegations({
        balance: freezable,
        resources: { tronPower: 10, votes: [{ address: "sr-1", voteCount: 4 }] },
      });

      expect(await screen.findByText("You still have votes remaining")).toBeTruthy();
    });

    it("has no footer once every vote is cast", async () => {
      renderDelegations({ balance: freezable, resources: votingResources() });

      await screen.findByText("Votes (2)");

      expect(screen.queryByText("You still have votes remaining")).toBeNull();
    });
  });

  describe("navigation", () => {
    it("opens the earn flow of the account from the empty state action", async () => {
      const { navigate } = renderDelegations({ balance: freezable, resources: noStaking });

      fireEvent.press((await screen.findAllByText("Earn rewards"))[1]);

      expect(navigate).toHaveBeenCalledWith({ type: "earn", accountUUID: testAccountUUID });
    });

    it.each([
      ["Manage votes", "REVOTE"],
      ["Claim", "CLAIM_REWARDS"],
    ])("opens the staking journey for %s as %s", async (label, pendingAction) => {
      const { navigate } = renderDelegations({
        balance: freezable,
        resources: votingResources({ unwithdrawnReward: String(ONE_TRX) }),
      });

      fireEvent.press(await screen.findByText(label));

      expect(navigate).toHaveBeenCalledWith({
        type: "earnProvider",
        accountUUID: testAccountUUID,
        yieldId: "tron-trx-native-staking",
        pendingAction,
      });
    });

    it("opens the Tron staking page from the learn more link", async () => {
      renderDelegations({ balance: freezable, resources: noStaking });

      fireEvent.press(await screen.findByText("How voting works"));

      expect(testOpenExternal).toHaveBeenCalledWith(
        expect.stringContaining("ledger.com/staking-tron"),
      );
    });
  });
});
