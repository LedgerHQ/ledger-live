import React from "react";
import { render, screen } from "tests/testSetup";
import { AccountUUIDSchema } from "@domain/entity-account";
import type { TronVotes } from "@features/flow-coin-ui-tron";
import { useCoinUIHost } from "@features/platform-coin-ui";
import { tronUI } from "../tronUI";
import Votes from ".";

jest.mock("@features/platform-coin-ui", () => ({
  ...jest.requireActual("@features/platform-coin-ui"),
  useCoinUIHost: jest.fn(),
}));
jest.mock("../tronUI", () => ({
  tronUI: { useTronVotes: jest.fn(), useOpenStaking: jest.fn() },
}));

const accountUUID = AccountUUIDSchema.parse("4f0e8f7e-9c1b-5a52-8d5b-3a2f6c1d9e10");
const startStaking = jest.fn();

const tronVotes = (overrides: Partial<TronVotes> = {}): TronVotes => ({
  tronPower: 0,
  votes: [],
  totalVotesUsed: 0,
  unwithdrawnReward: "0 TRX",
  hasRewards: false,
  durationDays: 0,
  ...overrides,
});
const partlyVoted = tronVotes({
  tronPower: 10,
  totalVotesUsed: 4,
  votes: [{ address: "sr-1", name: "SR 1", voteCount: 4, isSR: true }],
});

const mockCanEarn = (canEarn: boolean) =>
  jest.mocked(useCoinUIHost).mockReturnValue({
    useFormatAmount: () => (_assetId, amount) => amount,
    useDiscreetMode: () => false,
    useEarnLabel: () => "Earn",
    useAddressExplorerUrl: () => () => undefined,
    useCanEarn: () => canEarn,
    useNavigate: () => () => undefined,
  });
const mockVotes = (votes: TronVotes | null) =>
  jest.mocked(tronUI.useTronVotes).mockReturnValue(votes);

describe("Tron Votes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(tronUI.useOpenStaking).mockReturnValue(startStaking);
    mockCanEarn(true);
    mockVotes(tronVotes());
  });

  it("renders nothing while the votes are unknown", () => {
    mockVotes(null);
    render(<Votes accountUUID={accountUUID} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("starts earning from the empty state", async () => {
    const { user } = render(<Votes accountUUID={accountUUID} />);
    await user.click(screen.getByRole("button", { name: "Earn rewards" }));
    expect(startStaking).toHaveBeenCalledWith(accountUUID, "stake");
  });

  it("disables the empty state action when the account cannot earn", () => {
    mockCanEarn(false);
    render(<Votes accountUUID={accountUUID} />);
    expect(screen.getByRole("button", { name: "Earn rewards" })).toBeDisabled();
  });

  it("starts earning from the remaining votes footer", async () => {
    mockVotes(partlyVoted);
    const { user } = render(<Votes accountUUID={accountUUID} />);
    await user.click(screen.getByRole("button", { name: "Vote now" }));
    expect(startStaking).toHaveBeenCalledWith(accountUUID, "stake");
  });

  it("disables the remaining votes action when the account cannot earn", () => {
    mockCanEarn(false);
    mockVotes(partlyVoted);
    render(<Votes accountUUID={accountUUID} />);
    expect(screen.getByRole("button", { name: "Vote now" })).toBeDisabled();
  });

  it("opens the vote journey from the header", async () => {
    mockVotes(partlyVoted);
    const { user } = render(<Votes accountUUID={accountUUID} />);
    await user.click(screen.getByRole("button", { name: "Manage votes" }));
    expect(startStaking).toHaveBeenCalledWith(accountUUID, "vote");
  });

  it("claims the available rewards from the header", async () => {
    mockVotes({ ...partlyVoted, hasRewards: true, unwithdrawnReward: "2 TRX" });
    const { user } = render(<Votes accountUUID={accountUUID} />);
    await user.click(screen.getByRole("button", { name: "Claim 2 TRX" }));
    expect(startStaking).toHaveBeenCalledWith(accountUUID, "claim");
  });
});
