import BigNumber from "bignumber.js";
import { act, renderHook } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import type { StakingAccount, StakingResources } from "@ledgerhq/types-live";
import { openModal } from "~/renderer/actions/modals";
import { useCosmosDelegationsViewModel } from "./useCosmosDelegationsViewModel";
import { useCosmosUndelegationsViewModel } from "./useCosmosUndelegationsViewModel";

const mockDispatch = jest.fn();
const mockNavigate = jest.fn();

jest.mock("LLD/hooks/redux", () => ({
  ...jest.requireActual("LLD/hooks/redux"),
  useDispatch: () => mockDispatch,
}));
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));
jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));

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
      pendingRewardsBalance: new BigNumber(0),
      ...resources,
    },
  }) as unknown as CosmosAccount & StakingAccount;

const getProps = (account: CosmosAccount & StakingAccount) =>
  renderHook(() => useCosmosDelegationsViewModel(account)).result.current;

const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);

describe("useCosmosDelegationsViewModel", () => {
  beforeEach(() => jest.clearAllMocks());

  it("maps a delegation to a row with its validator, status and amounts", () => {
    const { rows } = getProps(accountWith({ delegations: [delegation("val-1", 1)] }));

    expect(rows).toEqual([
      expect.objectContaining({
        id: "val-1",
        validator: { name: "Validator One" },
        status: expect.objectContaining({ appearance: "success" }),
      }),
    ]);
    expect(rows[0].cells.delegated.value).toContain("2");
    expect(rows[0].actions.map(({ id }) => id)).toEqual(["redelegate", "undelegate", "claim"]);
  });

  it("explains why a validator cannot be redelegated from yet", () => {
    const { rows } = getProps(
      accountWith({
        delegations: [delegation("val-1")],
        redelegations: [{ validatorDstAddress: "val-1", completionDate: future }],
      }),
    );

    expect(rows[0].actions[0].disabledReason).toMatch(/You can redelegate again/);
  });

  it("disables redelegate and undelegate once the chain limits are reached", () => {
    const pending = Array.from({ length: 7 }, (_, index) => ({
      validatorDstAddress: `other-${index}`,
      completionDate: future,
    }));

    const { rows } = getProps(
      accountWith({
        delegations: [delegation("val-1")],
        redelegations: pending,
        unbondings: pending,
      }),
    );

    expect(rows[0].actions.map(({ disabledReason }) => disabledReason)).toEqual([
      "You cannot redelegate more than 7 validators at a time",
      "You cannot undelegate more than 7 validators at a time",
    ]);
  });

  it.each([
    ["redelegate", "MODAL_COSMOS_REDELEGATE"],
    ["undelegate", "MODAL_COSMOS_UNDELEGATE"],
    ["claim", "MODAL_COSMOS_CLAIM_REWARDS"],
  ] as const)("opens the %s modal for a row", (actionId, modal) => {
    const account = accountWith({ delegations: [delegation("val-1", 1)] });
    const props = getProps(account);

    act(() => props.onSelectRowAction("val-1", actionId));

    expect(mockDispatch).toHaveBeenCalledWith(
      openModal(modal, expect.objectContaining({ account, validatorAddress: "val-1" })),
    );
  });

  it("disables claiming while there are no rewards", () => {
    const { headerActions } = getProps(accountWith({ delegations: [delegation("val-1")] }));

    expect(headerActions).toEqual([
      expect.objectContaining({ id: "delegate", disabledReason: undefined }),
      expect.objectContaining({ id: "claim", disabledReason: "No rewards available" }),
    ]);
  });

  it("disables delegating when the balance is too low", () => {
    const props = getProps(accountWith({}, "cosmos", new BigNumber(0)));

    expect(props.emptyState?.actionDisabled).toBe(true);
    expect(props.emptyState?.description).toMatch(/do not have enough funds/);
  });

  it("opens the rewards info modal from the empty state", () => {
    const account = accountWith();
    const props = getProps(account);

    act(() => props.onStartDelegating());

    expect(mockDispatch).toHaveBeenCalledWith(openModal("MODAL_COSMOS_REWARDS_INFO", { account }));
  });

  it("only offers claiming on Cronos, and sends every entry to Stakekit", () => {
    const props = getProps(accountWith({ delegations: [delegation("val-1", 1)] }, "crypto_org"));

    expect(props.rows[0].actions.map(({ id }) => id)).toEqual(["claim"]);

    act(() => props.onSelectRowAction("val-1", "claim"));
    act(() => props.onSelectHeaderAction("delegate"));
    act(() => props.onStartDelegating());

    expect(mockNavigate).toHaveBeenCalledTimes(3);
    expect(mockNavigate).toHaveBeenCalledWith("/platform/stakekit", expect.anything());
    expect(mockDispatch).not.toHaveBeenCalled();
  });
});

const getUndelegations = (account: CosmosAccount & StakingAccount) =>
  renderHook(() => useCosmosUndelegationsViewModel(account)).result.current;

describe("useCosmosUndelegationsViewModel", () => {
  it("exposes nothing when nothing is undelegating", () => {
    expect(getUndelegations(accountWith())).toBeUndefined();
  });

  it("lists the undelegations with their completion date and the timelock notice", () => {
    const unbonding = { validatorAddress: "val-1", amount: ATOM(1), completionDate: future };

    const props = getUndelegations(accountWith({ unbondings: [unbonding, unbonding] }));

    expect(new Set(props?.rows.map(({ id }) => id)).size).toBe(2);
    expect(props?.rows[0].validator.name).toBe("Validator One");
    expect(props?.rows[0].cells.completionDate.value).toBe("in 10 days");
    expect(props?.footer?.title).toContain("21");
  });
});
