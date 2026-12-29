import BigNumber from "bignumber.js";
import { track } from "@shared/analytics";
import { act, renderHook } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { urls } from "~/config/urls";
import { openModal } from "~/renderer/actions/modals";
import { openURL } from "~/renderer/linking";
import { useCardanoDelegationsViewModel } from "./useCardanoDelegationsViewModel";

const mockDispatch = jest.fn();

jest.mock("LLD/hooks/redux", () => ({
  ...jest.requireActual("LLD/hooks/redux"),
  useDispatch: () => mockDispatch,
}));
jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));

const ADA = (value: number) => new BigNumber(value).times(1e6);

const accountWith = (delegation?: Record<string, unknown>): CardanoAccount =>
  ({
    type: "Account",
    id: "cardano-account",
    currency: getCryptoCurrencyById("cardano"),
    balance: ADA(10),
    operations: [],
    pendingOperations: [],
    cardanoResources: { delegation },
  }) as unknown as CardanoAccount;

const delegated = (overrides: Record<string, unknown> = {}) => ({
  status: true,
  poolId: "pool1abcdefghijklmnop",
  ticker: "LDGR",
  name: "Ledger pool",
  rewards: ADA(2),
  dRepHex: "drep",
  ...overrides,
});

const render = (account: CardanoAccount) =>
  renderHook(() => useCardanoDelegationsViewModel(account)).result.current;

describe("useCardanoDelegationsViewModel", () => {
  beforeEach(() => jest.clearAllMocks());

  it("maps the pool, the amount and the rewards to a single row", () => {
    const { rows } = render(accountWith(delegated()));

    expect(rows).toHaveLength(1);
    expect(rows[0].validator.name).toBe("LDGR - Ledger pool");
    expect(rows[0].cells.amount.value).toContain("10");
    expect(rows[0].cells.rewards.value).toContain("2");
    expect(rows[0].actions.map(({ id }) => id)).toEqual(["redelegate", "undelegate"]);
  });

  it("shows rewards below 0.0001 as <0.0001 with the exact amount in a tooltip", () => {
    const { rows } = render(accountWith(delegated({ rewards: ADA(0.000099) })));

    expect(rows[0].cells.rewards).toEqual({
      value: "<0.0001 ADA",
      tooltip: "0.000099 ADA",
      sensitive: true,
    });
  });

  it("shows no row without a delegation", () => {
    expect(render(accountWith(undefined)).rows).toEqual([]);
  });

  it("opens the delegate modal to change the delegation", () => {
    const account = accountWith(delegated());
    const { onSelectRowAction } = render(account);

    act(() => onSelectRowAction("pool", "redelegate"));

    expect(mockDispatch).toHaveBeenCalledWith(openModal("MODAL_CARDANO_DELEGATE", { account }));
  });

  it.each(["drep", undefined])("opens the undelegate modal when the DRep is %s", dRepHex => {
    const account = accountWith(delegated({ dRepHex }));
    const { onSelectRowAction } = render(account);

    act(() => onSelectRowAction("pool", "undelegate"));

    expect(mockDispatch).toHaveBeenCalledWith(openModal("MODAL_CARDANO_UNDELEGATE", { account }));
  });

  it("opens the rewards info modal from the empty state", () => {
    const account = accountWith(undefined);

    const { onStartDelegating } = render(account);

    act(() => onStartDelegating());

    expect(mockDispatch).toHaveBeenCalledWith(openModal("MODAL_CARDANO_REWARDS_INFO", { account }));
  });

  it("opens the Cardano staking page from the learn more link", () => {
    render(accountWith(undefined)).onLearnMore?.();

    expect(openURL).toHaveBeenCalledWith(urls.cardanoStakingRewards);
  });

  it.each([
    ["rewards", delegated()],
    ["no pool", delegated({ poolId: undefined, dRepHex: "2" })],
    ["no effective vote delegation", delegated({ dRepHex: undefined })],
    ["an unknown vote delegation", delegated()],
  ])("offers the claim with %s", (_name, delegation) => {
    expect(render(accountWith(delegation)).headerActions).toEqual([
      { id: "claim", label: "Claim rewards", disabledReason: undefined },
    ]);
  });

  it("disables the claim without rewards", () => {
    const account = accountWith(delegated({ rewards: ADA(0) }));

    expect(render(account).headerActions?.[0].disabledReason).toBe(
      "There are no rewards to claim.",
    );
  });

  it("disables the claim while an operation is pending", () => {
    const account = { ...accountWith(delegated({ rewards: ADA(0) })), pendingOperations: [{}] };

    expect(render(account as CardanoAccount).headerActions?.[0].disabledReason).toMatch(
      /A transaction is waiting for confirmation/,
    );
  });

  it.each([
    ["staking data", undefined],
    ["a pool and rewards", delegated({ poolId: undefined, rewards: ADA(0) })],
  ])("shows no claim without %s", (_name, delegation) => {
    expect(render(accountWith(delegation)).headerActions).toEqual([]);
  });

  it("opens the claim flow and tracks the click", () => {
    const account = accountWith(delegated());
    const { onSelectHeaderAction } = render(account);

    act(() => onSelectHeaderAction("claim"));

    expect(mockDispatch).toHaveBeenCalledWith(
      openModal("MODAL_CARDANO_UNDELEGATE", { account, kind: "claimRewards" }),
    );
    expect(track).toHaveBeenCalledWith("button_clicked2", {
      flow: "stake",
      action: "claim_rewards",
      currency: "ADA",
      source: "Account Page",
      page: "Page Account",
      button: "claim rewards",
    });
  });
});
