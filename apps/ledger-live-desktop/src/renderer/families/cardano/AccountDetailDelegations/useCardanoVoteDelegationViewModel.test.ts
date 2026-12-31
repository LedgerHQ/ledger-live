import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import type { Operation } from "@ledgerhq/types-live";
import { track } from "@shared/analytics";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import { useCardanoVoteDelegationViewModel } from "./useCardanoVoteDelegationViewModel";

jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));
jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

const DREP_HEX = "2249731f2f975e2c22fe15c7235f8af94f0354d901079dd5327163747f";
const DREP_ID = "drep1yfyhx8e0ja0zcgh7zhrjxhu2l98sx4xeqyrem4fjw93hglcvg8qyg";
const DREP_ID_PREVIEW = "drep1yfyhx...hglcvg8qyg";

const accountWith = (
  delegation?: Record<string, unknown>,
  currencyId = "cardano",
): CardanoAccount =>
  ({
    ...genAccount("cardano-vote", {
      currency: getCryptoCurrencyById(currencyId),
      operationsSize: 0,
    }),
    cardanoResources: { delegation },
  }) as unknown as CardanoAccount;

const render = (account: CardanoAccount, enabled = true) =>
  renderHook(() => useCardanoVoteDelegationViewModel(account), {
    initialState: withFlagOverrides({ cardanoVoteDelegation: { enabled } }),
  }).result.current;

describe("useCardanoVoteDelegationViewModel", () => {
  beforeEach(() => jest.clearAllMocks());

  it("should show nothing when the feature flag is off", () => {
    expect(render(accountWith({ dRepHex: DREP_HEX }), false)).toBeNull();
  });

  it("should offer to start when there is no vote delegation", () => {
    const props = render(accountWith(undefined));

    expect(props?.rows).toEqual([]);
    expect(props?.emptyState).toEqual({
      description: expect.any(String),
      learnMoreLabel: "How vote delegation works",
      actionLabel: "Start vote delegation",
    });
    expect(props?.onOpenValidator).toBeUndefined();
  });

  it("should show the DRep name with its shortened ID when the DRep is registered", () => {
    const props = render(accountWith({ dRepHex: DREP_HEX, dRepName: "Army of Spies" }));

    expect(props?.rows).toHaveLength(1);
    expect(props?.rows[0].validator).toEqual({
      name: "Army of Spies",
      description: DREP_ID_PREVIEW,
    });
    expect(props?.rows[0].actions).toEqual([{ id: "change", label: "Change vote delegation" }]);
  });

  it("should open the DRep on the explorer without the URL in analytics", () => {
    const props = render(accountWith({ dRepHex: DREP_HEX }));

    act(() => props?.onOpenValidator?.(DREP_ID));

    expect(openURL).toHaveBeenCalledWith(
      `https://cardanoscan.io/dRep/${DREP_ID}`,
      "OpenURL",
      {},
      { sensitive: true },
    );
    expect(track).toHaveBeenCalledWith(
      "button_clicked2",
      expect.objectContaining({ flow: "governance", button: "DRep explorer" }),
    );
  });

  it("should show the shortened DRep ID alone when the DRep has no name", () => {
    const props = render(accountWith({ dRepHex: DREP_HEX }));

    expect(props?.rows[0].validator).toEqual({ name: DREP_ID_PREVIEW });
  });

  it("should open a preprod DRep on the preprod explorer", () => {
    const props = render(accountWith({ dRepHex: DREP_HEX }, "cardano_testnet"));

    act(() => props?.onOpenValidator?.(DREP_ID));

    expect(openURL).toHaveBeenCalledWith(
      `https://preprod.cardanoscan.io/dRep/${DREP_ID}`,
      "OpenURL",
      {},
      { sensitive: true },
    );
  });

  it("should show no vote delegation when the DRep retired", () => {
    const props = render(accountWith({ dRepHex: DREP_HEX, dRepRetired: true }));

    expect(props?.rows).toEqual([]);
    expect(props?.onOpenValidator).toBeUndefined();
  });

  describe("when the DRep registered again after it retired", () => {
    const accountWithVoteOn = (date: string): CardanoAccount => ({
      ...accountWith({
        dRepHex: DREP_HEX,
        dRepRetired: false,
        dRepRegisteredAt: "2026-08-11T12:33:00.000Z",
      }),
      operations: [
        {
          date: new Date(date),
          extra: { voteTarget: { type: "drep", dRepId: DREP_ID } },
        } as unknown as Operation,
      ],
    });

    it("should show no vote delegation when the vote is older than the registration", () => {
      const props = render(accountWithVoteOn("2026-06-01T00:00:00.000Z"));

      expect(props?.rows).toEqual([]);
      expect(props?.onOpenValidator).toBeUndefined();
      expect(props?.emptyState?.actionLabel).toBe("Start vote delegation");
    });

    it("should show the DRep when the vote is newer than the registration", () => {
      const props = render(accountWithVoteOn("2026-09-21T18:17:19.000Z"));

      expect(props?.rows).toHaveLength(1);
    });
  });

  it.each([
    ["2", "Always Abstain", "Abstains on every governance action"],
    ["3", "Always No Confidence", "Votes No, except Yes on no-confidence"],
  ])(
    "should show the predefined target without explorer link when the backend returns %s",
    (dRepHex, name, description) => {
      const props = render(accountWith({ dRepHex }));

      expect(props?.rows).toHaveLength(1);
      expect(props?.rows[0].validator).toEqual({ name, description });
      expect(props?.onOpenValidator).toBeUndefined();
    },
  );

  it.each([
    ["Start vote delegation", undefined, "onStartDelegating"],
    ["Change vote delegation", { dRepHex: "2" }, "onSelectRowAction"],
  ] as const)("should open the flow when %s is clicked", (button, delegation, handler) => {
    const account = accountWith(delegation);
    const { result, store } = renderHook(() => useCardanoVoteDelegationViewModel(account), {
      initialState: withFlagOverrides({ cardanoVoteDelegation: { enabled: true } }),
    });

    act(() => result.current?.[handler]("abstain", "change"));

    expect(store.getState().dialogsWithData.FAMILY_DIALOG).toEqual({
      isOpen: true,
      data: { accountId: account.id, params: { screen: "voteDelegation" } },
    });
    expect(track).toHaveBeenCalledWith(
      "button_clicked2",
      expect.objectContaining({ flow: "governance", page: "Page Account", button }),
    );
  });

  describe("with a registered stake key", () => {
    const CHANGE = { id: "change", label: "Change vote delegation" };
    const STOP = { id: "stop", label: "Stop vote delegation" };
    const RECOVER = { id: "recoverDeposit", label: "Recover deposit" };
    const registered = { status: true, poolId: undefined };
    const retired = { dRepHex: DREP_HEX, dRepRetired: true };

    it("should offer to change or stop a vote delegation", () => {
      const props = render(accountWith({ ...registered, dRepHex: "2" }));

      expect(props?.rows[0].actions).toEqual([CHANGE, STOP]);
      expect(props?.headerActions).toEqual([]);
    });

    it.each([
      ["no vote delegation", {}],
      ["a retired DRep", retired],
    ])("should offer to recover the deposit with %s", (_name, delegation) => {
      const props = render(accountWith({ ...registered, ...delegation }));

      expect(props?.rows).toEqual([]);
      expect(props?.headerActions).toEqual([RECOVER]);
      expect(props?.emptyState?.actionLabel).toBe("Start vote delegation");
    });

    it("should offer only to stop a vote delegation that cannot be read", () => {
      const props = render(accountWith({ ...registered, dRepHex: "ff" }));

      expect(props).toMatchObject({ title: "Vote delegation", rows: [], headerActions: [STOP] });
      expect(props?.emptyState).toBeUndefined();
    });

    it.each([
      ["a vote delegation", { dRepHex: "2" }, [[CHANGE]]],
      ["a retired DRep", retired, []],
    ])("should leave the deposit to the pool block with a pool and %s", (_name, vote, actions) => {
      const props = render(accountWith({ status: true, poolId: "pool1", ...vote }));

      expect(props?.rows.map(row => row.actions)).toEqual(actions);
      expect(props?.headerActions).toEqual([]);
    });

    it("should show nothing with a pool when the vote delegation cannot be read", () => {
      expect(render(accountWith({ status: true, poolId: "pool1", dRepHex: "ff" }))).toBeNull();
    });

    it.each([
      ["Stop vote delegation", { dRepHex: "2" }, STOP.id, "stopVote"],
      ["Recover deposit", {}, RECOVER.id, "recoverDeposit"],
    ])("should open the undelegation flow from %s", (button, vote, actionId, kind) => {
      const account = accountWith({ ...registered, ...vote });
      const { result, store } = renderHook(() => useCardanoVoteDelegationViewModel(account), {
        initialState: withFlagOverrides({ cardanoVoteDelegation: { enabled: true } }),
      });

      act(() => result.current?.onSelectRowAction("abstain", actionId));

      expect(store.getState().modals.MODAL_CARDANO_UNDELEGATE).toEqual({
        isOpened: true,
        data: { account, kind },
      });
      expect(track).toHaveBeenCalledWith(
        "button_clicked2",
        expect.objectContaining({ flow: "governance", page: "Page Account", button }),
      );
    });
  });

  it("should show nothing when the vote delegation cannot be read", () => {
    expect(render(accountWith({ dRepHex: "ff" }))).toBeNull();
  });

  it("should open the vote delegation article when learn more is clicked", () => {
    render(accountWith(undefined))?.onLearnMore?.();

    expect(openURL).toHaveBeenCalledWith(urls.cardanoStakingRewards);
    expect(track).toHaveBeenCalledWith(
      "button_clicked2",
      expect.objectContaining({ flow: "governance", button: "How vote delegation works" }),
    );
  });
});
