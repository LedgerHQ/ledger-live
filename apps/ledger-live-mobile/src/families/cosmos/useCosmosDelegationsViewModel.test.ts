import BigNumber from "bignumber.js";
import { act, renderHook } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import { getAccountBannerState } from "@ledgerhq/live-common/families/cosmos/banner";
import type { StakingAccount, StakingResources } from "@ledgerhq/types-live";
import { NavigatorName, ScreenName } from "~/const";
import { useCosmosDelegationsViewModel } from "./useCosmosDelegationsViewModel";
import { useCosmosUndelegationsViewModel } from "./useCosmosUndelegationsViewModel";

const mockNavigate = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
  useRoute: () => ({ key: "account", name: "Account" }),
}));
jest.mock("LLM/hooks/useStake/useStake", () => ({
  useStake: () => ({ getCanStakeCurrency: () => true }),
}));
jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: () => ({}),
}));
jest.mock("@ledgerhq/live-common/bridge/useBridgeTransaction", () => () => ({
  transaction: { family: "cosmos", mode: "redelegate" },
}));
jest.mock("@ledgerhq/live-common/families/cosmos/banner", () => ({
  getAccountBannerState: jest.fn(),
}));

const ATOM = (value: number) => new BigNumber(value).times(1e6);

const delegation = (validatorAddress: string, pendingRewards = 0) => ({
  validatorAddress,
  amount: ATOM(2),
  pendingRewards: ATOM(pendingRewards),
  status: "bonded",
});

const accountWith = (
  resources: Partial<Record<keyof StakingResources, unknown>> = {},
  currencyId = "cosmos",
  spendable = ATOM(10),
) =>
  ({
    type: "Account",
    id: "cosmos-account",
    currency: getCryptoCurrencyById(currencyId),
    spendableBalance: spendable,
    stakingResources: {
      delegations: [],
      redelegations: [],
      unbondings: [],
      validators: [{ validatorAddress: "val-1", name: "Validator One" }],
      ...resources,
    },
  }) as unknown as CosmosAccount & StakingAccount;

const getProps = (account: CosmosAccount & StakingAccount) =>
  renderHook(() => useCosmosDelegationsViewModel(account)).result.current;

const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);

const noBanner = {
  display: false,
  redelegate: false,
  validatorSrcAddress: "",
  ledgerValidator: undefined,
};

describe("useCosmosDelegationsViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getAccountBannerState).mockReturnValue(noBanner);
  });

  it("maps a delegation to a row and disables claiming without rewards", () => {
    const { rows, headerActions } = getProps(accountWith({ delegations: [delegation("val-1")] }));

    expect(rows[0]).toMatchObject({
      id: "val-1",
      validator: { name: "Validator One" },
      details: "val-1",
    });
    expect(rows[0].actions.map(({ id }) => id)).toEqual(["redelegate", "claim", "undelegate"]);
    expect(rows[0].actions[1].disabledReason).toBe("No rewards available");
    expect(headerActions?.[1]).toMatchObject({
      id: "claim",
      disabledReason: "No rewards available",
    });
  });

  it("shows where and until when a delegation was redelegated", () => {
    const { rows } = getProps(
      accountWith({
        delegations: [delegation("val-1")],
        redelegations: [
          {
            validatorSrcAddress: "val-0",
            validatorDstAddress: "val-1",
            completionDate: future,
          },
        ],
      }),
    );

    expect(rows[0].cells.redelegatedFrom.value).toBe("val-0");
    expect(rows[0].actions[0].disabledReason).toMatch(/You can redelegate again/);
  });

  it.each([
    ["redelegate", NavigatorName.CosmosRedelegationFlow, ScreenName.CosmosRedelegationValidator],
    ["undelegate", NavigatorName.CosmosUndelegationFlow, ScreenName.CosmosUndelegationAmount],
    ["claim", NavigatorName.CosmosClaimRewardsFlow, ScreenName.CosmosClaimRewardsMethod],
  ])("opens the %s flow for a row", (actionId, navigator, screen) => {
    const props = getProps(accountWith({ delegations: [delegation("val-1", 1)] }));

    act(() => props.onSelectRowAction("val-1", actionId));

    expect(mockNavigate).toHaveBeenCalledWith(navigator, {
      screen,
      params: expect.objectContaining({ accountId: "cosmos-account" }),
    });
  });

  it("opens the validator selection to claim all rewards", () => {
    const props = getProps(accountWith({ delegations: [delegation("val-1", 1)] }));

    act(() => props.onSelectHeaderAction("claim"));

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.CosmosClaimRewardsFlow, {
      screen: ScreenName.CosmosClaimRewardsValidator,
      params: { accountId: "cosmos-account" },
    });
  });

  it("does not suggest delegating again to an account that already delegates", () => {
    jest.mocked(getAccountBannerState).mockReturnValue({ ...noBanner, display: true });

    const props = getProps(accountWith({ delegations: [delegation("val-1")] }));

    expect(props.footer).toBeUndefined();
  });

  it("offers to redelegate to the Ledger validator from the footer", () => {
    jest.mocked(getAccountBannerState).mockReturnValue({
      display: true,
      redelegate: true,
      validatorSrcAddress: "val-1",
      ledgerValidator: undefined,
    });
    const props = getProps(accountWith({ delegations: [delegation("val-1")] }));

    act(() => props.onSelectFooterAction?.());

    expect(props.footer?.title).toBe("Redelegate to Ledger");
    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.CosmosRedelegationFlow, {
      screen: ScreenName.CosmosDefaultRedelegationAmount,
      params: expect.objectContaining({ validatorSrcAddress: "val-1" }),
    });
  });

  it("only offers claiming on Cronos and sends it to Stakekit", () => {
    const props = getProps(accountWith({ delegations: [delegation("val-1", 1)] }, "crypto_org"));

    expect(props.rows[0].actions.map(({ id }) => id)).toEqual(["claim"]);

    act(() => props.onSelectRowAction("val-1", "claim"));

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Base, {
      screen: ScreenName.PlatformApp,
      params: expect.objectContaining({ platform: "stakekit" }),
    });
  });
});

const getUndelegations = (account: CosmosAccount & StakingAccount) =>
  renderHook(() => useCosmosUndelegationsViewModel(account)).result.current;

describe("useCosmosUndelegationsViewModel", () => {
  it("exposes nothing when nothing is undelegating", () => {
    expect(getUndelegations(accountWith())).toBeUndefined();
  });

  it("lists each undelegation with its completion date", () => {
    const unbonding = { validatorAddress: "val-1", amount: ATOM(1), completionDate: future };

    const props = getUndelegations(accountWith({ unbondings: [unbonding, unbonding] }));

    expect(new Set(props?.rows.map(({ id }) => id)).size).toBe(2);
    expect(props?.rows[0].validator.name).toBe("Validator One");
    expect(props?.rows[0].cells.completionDate.value).toContain("10");
  });
});
