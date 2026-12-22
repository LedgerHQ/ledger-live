import { Linking } from "react-native";
import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { track } from "@shared/analytics";
import { urls } from "~/utils/urls";
import { useCardanoVoteDelegationViewModel } from "./useCardanoVoteDelegationViewModel";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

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
    overrideInitialState: withFlagOverrides({ cardanoVoteDelegation: { enabled } }),
  }).result.current;

describe("useCardanoVoteDelegationViewModel", () => {
  let openURL: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
  });

  it("should show nothing when the feature flag is off", () => {
    expect(render(accountWith({ dRepHex: DREP_HEX }), false)).toBeNull();
  });

  it("should show the empty state without action when there is no vote delegation", () => {
    const props = render(accountWith(undefined));

    expect(props?.rows).toEqual([]);
    expect(props?.emptyState).toEqual({
      description: expect.any(String),
      learnMoreLabel: "How vote delegation works",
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
  });

  it("should open the DRep on the explorer from the row sheet", () => {
    const props = render(accountWith({ dRepHex: DREP_HEX }));

    expect(props?.onOpenRow?.(DREP_ID)).toBe(false);
    act(() => props?.onOpenValidator?.(DREP_ID));

    expect(openURL).toHaveBeenCalledWith(`https://cardanoscan.io/dRep/${DREP_ID}`);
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

    expect(openURL).toHaveBeenCalledWith(`https://preprod.cardanoscan.io/dRep/${DREP_ID}`);
  });

  it("should show no vote delegation when the DRep retired", () => {
    const props = render(accountWith({ dRepHex: DREP_HEX, dRepRetired: true }));

    expect(props?.rows).toEqual([]);
    expect(props?.onOpenValidator).toBeUndefined();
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
      expect(props?.onOpenRow?.(props.rows[0].id)).toBe(true);
    },
  );

  it("should show nothing when the vote delegation cannot be read", () => {
    expect(render(accountWith({ dRepHex: "ff" }))).toBeNull();
  });

  it("should open the vote delegation article when learn more is pressed", () => {
    render(accountWith(undefined))?.onLearnMore?.();

    expect(openURL).toHaveBeenCalledWith(urls.cardanoStaking);
    expect(track).toHaveBeenCalledWith(
      "button_clicked2",
      expect.objectContaining({ flow: "governance", button: "How vote delegation works" }),
    );
  });
});
