import { track } from "@shared/analytics";
import { Linking } from "react-native";
import BigNumber from "bignumber.js";
import { act, renderHook } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { NavigatorName, ScreenName } from "~/const";
import { urls } from "~/utils/urls";
import { useCardanoDelegationsViewModel } from "./useCardanoDelegationsViewModel";

const mockNavigate = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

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
  poolId: "pool1abcdefghijklmnop",
  name: "Ledger pool",
  status: true,
  rewards: ADA(2),
  dRepHex: "drep",
  ...overrides,
});

const render = (account: CardanoAccount) =>
  renderHook(() => useCardanoDelegationsViewModel(account));

describe("useCardanoDelegationsViewModel", () => {
  beforeEach(() => jest.clearAllMocks());

  it("maps the pool, its status, the amount and the rewards to a single row", () => {
    const { rows } = render(accountWith(delegated())).result.current;

    expect(rows).toHaveLength(1);
    expect(rows[0].validator.name).toBe("Ledger pool");
    expect(rows[0].status?.appearance).toBe("success");
    expect(rows[0].actions.map(({ id }) => id)).toEqual(["redelegate", "undelegate"]);
  });

  it("marks an inactive pool as such", () => {
    const { rows } = render(accountWith(delegated({ status: false }))).result.current;

    expect(rows[0].status?.appearance).toBe("error");
  });

  it("shows no row without a delegation", () => {
    expect(render(accountWith(undefined)).result.current.rows).toEqual([]);
  });

  it("starts the delegation flow from the empty state", () => {
    const { result } = render(accountWith(undefined));

    act(() => result.current.onStartDelegating());

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.CardanoDelegationFlow, {
      screen: ScreenName.CardanoDelegationStarted,
      params: { accountId: "cardano-account" },
    });
  });

  it("opens the delegation summary to change the delegation", () => {
    const { result } = render(accountWith(delegated()));

    act(() => result.current.onSelectRowAction("pool", "redelegate"));

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.CardanoDelegationFlow, {
      screen: ScreenName.CardanoDelegationSummary,
      params: { accountId: "cardano-account" },
    });
  });

  it.each(["drep", undefined])("opens the undelegation when the DRep is %s", dRepHex => {
    const { result } = render(accountWith(delegated({ dRepHex })));

    act(() => result.current.onSelectRowAction("pool", "undelegate"));

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.CardanoUndelegationFlow, {
      screen: ScreenName.CardanoUndelegationSummary,
      params: { accountId: "cardano-account" },
    });
  });

  describe("claim rewards", () => {
    const claimOf = (account: CardanoAccount) => render(account).result.current.headerActions;
    const pending = (account: CardanoAccount): CardanoAccount => ({
      ...account,
      pendingOperations: [{ id: "op" } as CardanoAccount["pendingOperations"][number]],
    });
    const registered = (overrides: Record<string, unknown> = {}) =>
      accountWith(delegated({ dRepHex: "2", ...overrides }));
    const action = (disabledReason?: string) => [
      { id: "claim", label: "Claim rewards", disabledReason },
    ];

    it.each([
      ["there are rewards", registered(), action()],
      ["there is no pool", registered({ poolId: undefined }), action()],
      ["the vote delegation is not effective", registered({ dRepHex: undefined }), action()],
      [
        "the vote delegation is unknown",
        registered({ dRepHex: "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab" }),
        action(),
      ],
      [
        "there are no rewards",
        registered({ rewards: ADA(0) }),
        action("There are no rewards to claim."),
      ],
      [
        "an operation is pending",
        pending(registered()),
        action(expect.stringContaining("A transaction is waiting for confirmation")),
      ],
    ])("offers the claim as expected when %s", (_name, account, expected) => {
      expect(claimOf(account)).toEqual(expected);
    });

    it.each([
      ["without a delegation", accountWith(undefined)],
      [
        "without a pool once the rewards are claimed",
        registered({ poolId: undefined, rewards: ADA(0) }),
      ],
      [
        "without a pool and rewards while an operation is pending",
        pending(registered({ poolId: undefined, rewards: ADA(0) })),
      ],
    ])("offers no claim %s", (_name, account) => {
      expect(claimOf(account)).toEqual([]);
    });

    it("opens the flow for the claim and tracks the button", () => {
      const { result } = render(registered());

      act(() => result.current.onSelectHeaderAction("claim"));

      expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.CardanoUndelegationFlow, {
        screen: ScreenName.CardanoUndelegationSummary,
        params: { accountId: "cardano-account", kind: "claimRewards" },
      });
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

  it("opens the Cardano staking page from the learn more link", () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);

    render(accountWith(undefined)).result.current.onLearnMore?.();

    expect(openURL).toHaveBeenCalledWith(urls.cardanoStaking);
  });
});
