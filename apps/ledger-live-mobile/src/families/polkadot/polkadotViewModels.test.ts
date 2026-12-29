import { act, renderHook } from "@tests/test-renderer";
import { DOT, polkadotAccount } from "./polkadotAccount.fixture";
import { usePolkadotNominationsViewModel } from "./usePolkadotNominationsViewModel";
import { usePolkadotUnbondingsViewModel } from "./usePolkadotUnbondingsViewModel";
import { NavigatorName, ScreenName } from "~/const";

const mockNavigate = jest.fn();
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));
jest.mock("LLM/hooks/useStake/useStake", () => ({
  useStake: () => ({ getRouteParamsForPlatformApp: () => undefined }),
}));
const mockElectionClosed = jest.fn(() => true);
jest.mock("@ledgerhq/live-common/families/polkadot/react", () => ({
  usePolkadotPreloadData: () => ({
    validators: [{ address: "val-1", identity: "Validator One", totalBonded: null }],
    staking: { electionClosed: mockElectionClosed() },
    minimumBondBalance: "0",
  }),
  usePolkadotStakingProgress: () => ({ electionClosed: mockElectionClosed() }),
  usePolkadotMinimumBondBalance: () => new (jest.requireActual("bignumber.js").default)(0),
}));

const nomination = (address: string, status: string | null) => ({
  address,
  status,
  value: DOT(5),
});

const getNominations = (account = polkadotAccount()) =>
  renderHook(() => usePolkadotNominationsViewModel(account)).result.current;

const getUnbondings = (account = polkadotAccount()) =>
  renderHook(() => usePolkadotUnbondingsViewModel(account)).result.current;

const unbondingAccount = () =>
  polkadotAccount({
    unlockedBalance: DOT(1),
    unlockings: [{ amount: DOT(2), completionDate: new Date(Date.now() + 86_400_000) }],
  });

describe("usePolkadotNominationsViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockElectionClosed.mockReturnValue(true);
  });

  it("lists the active nominations first, with their status", () => {
    const { props } = getNominations(
      polkadotAccount({
        nominations: [nomination("val-2", "waiting"), nomination("val-1", "active")],
      }),
    );

    expect(props.rows.map(({ validator }) => validator.name)).toEqual(["Validator One", "val-2"]);
    expect(props.rows.map(({ status }) => status?.appearance)).toEqual(["success", "neutral"]);
    expect(props.footer).toBeUndefined();
  });

  it("warns when no nomination is active", () => {
    const { props } = getNominations(polkadotAccount({ nominations: [nomination("val-1", null)] }));

    expect(props.rows[0].status?.appearance).toBe("warning");
    expect(props.footer?.title).toBe("There are no active nominations.");
  });

  it("says why a bonded account without nominations cannot nominate", () => {
    const { props } = getNominations(polkadotAccount());

    expect(props.emptyState?.actionDisabled).toBe(true);
    expect(props.emptyState?.description).toContain("You cannot nominate");
  });

  it("disables nominating during the election", () => {
    mockElectionClosed.mockReturnValue(false);

    const { props } = getNominations(
      polkadotAccount({ nominations: [nomination("val-1", "active")] }),
    );

    expect(props.headerActions?.[0].disabledReason).toBeDefined();
  });

  it("explains an account controlled by another one, and offers to change it", () => {
    const { props, isUnsupported } = getNominations(polkadotAccount({ controller: "other" }));

    expect(isUnsupported).toBe(true);
    expect(props.emptyState?.description).toContain("other");
    expect(props.headerActions?.map(({ id }) => id)).toEqual(["setController"]);
  });

  it("explains an account that is the controller of a stash", () => {
    const { props, isUnsupported } = getNominations(polkadotAccount({ stash: "stash-address" }));

    expect(isUnsupported).toBe(true);
    expect(props.emptyState?.description).toContain("stash-address");
  });

  it("opens the validator selection from the header", () => {
    const { props } = getNominations(
      polkadotAccount({ nominations: [nomination("val-1", "active")] }),
    );

    act(() => props.onSelectHeaderAction("nominate"));

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.PolkadotNominateFlow, {
      screen: ScreenName.PolkadotNominateSelectValidators,
      params: { accountId: "polkadot-account" },
    });
  });
});

describe("usePolkadotUnbondingsViewModel", () => {
  beforeEach(() => mockElectionClosed.mockReturnValue(true));

  it("keeps the id of an unbonding chunk once an earlier one is gone", () => {
    const later = { amount: DOT(3), completionDate: new Date(Date.now() + 172_800_000) };
    const earlier = { amount: DOT(2), completionDate: new Date(Date.now() + 86_400_000) };

    const before = getUnbondings(polkadotAccount({ unlockings: [earlier, later] }));
    const after = getUnbondings(polkadotAccount({ unlockings: [later] }));

    expect(after?.rows[0].id).toBe(before?.rows[1].id);
  });

  it("exposes nothing when nothing is unbonding", () => {
    expect(getUnbondings()).toBeUndefined();
  });

  it("offers to withdraw on the unbonded amount only", () => {
    const props = getUnbondings(unbondingAccount());

    expect(props?.rows.map(({ actions }) => actions.length)).toEqual([1, 0]);

    act(() => props?.onSelectRowAction("unbonded", "withdraw"));

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.PolkadotSimpleOperationFlow, {
      screen: ScreenName.PolkadotSimpleOperationStarted,
      params: { mode: "withdrawUnbonded", accountId: "polkadot-account" },
    });
  });
});
