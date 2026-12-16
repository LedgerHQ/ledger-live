import BigNumber from "bignumber.js";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { listSolanaStakingPositions } from "@ledgerhq/live-common/families/solana/logic";
import type { SolanaAccount } from "@ledgerhq/live-common/families/solana/types";
import type { StakingDelegation, StakingResources, StakingUnbonding } from "@ledgerhq/types-live";
import { abandonStakePosition, useShownStakePosition } from "@features/flow-stake-position";
import { urls } from "~/config/urls";
import { openModal } from "~/renderer/actions/modals";
import { openURL } from "~/renderer/linking";
import { useSolanaDelegationsViewModel } from "./useSolanaDelegationsViewModel";

const mockDispatch = jest.fn();

jest.mock("LLD/hooks/redux", () => ({
  ...jest.requireActual("LLD/hooks/redux"),
  useDispatch: () => mockDispatch,
}));
jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));

const mockNavigateToStakeForAccount = jest.fn();
jest.mock("LLD/hooks/useNavigateToStakeForAccount", () => ({
  useNavigateToStakeForAccount: () => ({
    navigateToStakeForAccount: mockNavigateToStakeForAccount,
  }),
}));
jest.mock("@ledgerhq/live-common/families/solana/react", () => ({
  useSolanaStakesWithMeta: jest.fn(),
}));

const { useSolanaStakesWithMeta } = jest.requireMock("@ledgerhq/live-common/families/solana/react");

const SOL = (value: number) => new BigNumber(value).times(1e9);

const delegation = (overrides: Partial<StakingDelegation> = {}): StakingDelegation => ({
  positionId: "stake-bonded",
  validatorAddress: "vote-bonded",
  amount: SOL(2),
  activeAmount: SOL(2),
  inactiveAmount: new BigNumber(0),
  withdrawableAmount: new BigNumber(0),
  pendingRewards: new BigNumber(0),
  status: "bonded",
  ...overrides,
});

const unbonding = (overrides: Partial<StakingUnbonding> = {}): StakingUnbonding => ({
  positionId: "stake-inactive",
  validatorAddress: "vote-inactive",
  amount: SOL(1),
  activeAmount: new BigNumber(0),
  inactiveAmount: SOL(1),
  withdrawableAmount: SOL(1),
  completionDate: new Date(0),
  status: "withdrawable",
  ...overrides,
});

const accountWith = (
  stakes: { delegations?: StakingDelegation[]; unbondings?: StakingUnbonding[] },
  spendableBalance = new BigNumber(0),
  currencyId = "solana",
): SolanaAccount =>
  ({
    type: "Account",
    id: "solana-account",
    currency: getCryptoCurrencyById(currencyId),
    spendableBalance,
    stakingResources: {
      delegations: stakes.delegations ?? [],
      redelegations: [],
      unbondings: stakes.unbondings ?? [],
    } as unknown as StakingResources,
  }) as unknown as SolanaAccount;

const metaFor = (
  validators: Record<string, { name?: string; img?: string; url?: string } | undefined> = {},
) =>
  useSolanaStakesWithMeta.mockImplementation(
    (_currency: unknown, resources: StakingResources | undefined) =>
      listSolanaStakingPositions(resources).map(stake => ({
        stake,
        meta: { validator: validators[stake.validatorAddress ?? ""] },
      })),
  );

type Flags = ReturnType<typeof withFlagOverrides>;

const render = (account: SolanaAccount, initialState?: Flags) =>
  renderHook(() => useSolanaDelegationsViewModel(account), { initialState });

const getProps = (account: SolanaAccount, initialState?: Flags) => {
  const { result } = render(account, initialState);
  if (!result.current) throw new Error("expected the view model to expose delegations");
  return { props: result.current, dispatch: mockDispatch };
};

const ACCOUNT_PAGE_ON = withFlagOverrides({
  ptxEarnSolStaking: { enabled: true, params: { accountPage: true } },
});

/**
 * Remote flags are read from JSON and nothing parses their params with the flag schema: the value
 * of `accountPage` may be anything.
 */
const remoteAccountPage = (json: string) =>
  withFlagOverrides({
    ptxEarnSolStaking: { enabled: true, params: JSON.parse(`{"accountPage":${json}}`) },
  });

describe("useSolanaDelegationsViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    metaFor();
  });

  describe("visibility", () => {
    it("exposes nothing when there is no stake and nothing to stake", () => {
      const { result } = render(accountWith({}));

      expect(result.current).toBeUndefined();
    });

    it("exposes the empty state when there is no stake but a spendable balance", () => {
      const { props } = getProps(accountWith({}, SOL(1)));

      expect(props.rows).toEqual([]);
      expect(props.headerActions).toEqual([]);
    });

    it("offers to add a delegation once there is at least one stake", () => {
      const { props } = getProps(accountWith({ delegations: [delegation()] }));

      expect(props.headerActions).toEqual([expect.objectContaining({ id: "delegate" })]);
    });
  });

  describe("rows", () => {
    it("shows the delegated and withdrawable amounts without an active share column", () => {
      const { props } = getProps(accountWith({ delegations: [delegation()] }));

      expect(props.columns.map(({ id }) => id)).toEqual(["delegated", "available"]);
      expect(props.rows[0]?.cells).not.toHaveProperty("active");
    });

    it("maps each stake with its validator, status and amounts", () => {
      metaFor({ "vote-bonded": { name: "Ledger Validator", img: "https://img/ledger.png" } });
      const { props } = getProps(
        accountWith({
          delegations: [delegation({ withdrawableAmount: SOL(0.5), activeAmount: SOL(1) })],
        }),
      );

      expect(props.rows).toHaveLength(1);
      expect(props.rows[0]).toMatchObject({
        id: "stake-bonded",
        validator: { name: "Ledger Validator", imageUrl: "https://img/ledger.png" },
        status: { appearance: "success" },
        cells: {
          delegated: { value: "2\u00a0SOL", sensitive: true },
          available: { value: "0.5\u00a0SOL", sensitive: true },
        },
      });
    });

    it("falls back to the validator address, then to a dash, for the validator name", () => {
      const { props } = getProps(
        accountWith({
          delegations: [delegation()],
          unbondings: [unbonding({ validatorAddress: "" })],
        }),
      );

      expect(props.rows.map(row => row.validator.name)).toEqual(["vote-bonded", "-"]);
    });

    it("shows a zero available amount when the stake exposes none", () => {
      const { props } = getProps(
        accountWith({ delegations: [delegation({ withdrawableAmount: undefined })] }),
      );

      expect(props.rows[0]?.cells["available"]).toEqual({ value: "0\u00a0SOL", sensitive: true });
    });

    it("shows an amount below 0.0001 as <0.0001 with the exact amount in a tooltip", () => {
      const { props } = getProps(
        accountWith({ delegations: [delegation({ withdrawableAmount: SOL(0.000013492) })] }),
      );

      expect(props.rows[0]?.cells["available"]).toEqual({
        value: "<0.0001 SOL",
        tooltip: "0.000013492 SOL",
        sensitive: true,
      });
    });

    it("falls back to the row index when a stake has no position id", () => {
      const { props } = getProps(
        accountWith({ delegations: [delegation({ positionId: undefined })] }),
      );

      expect(props.rows[0]?.id).toBe("0");
    });

    it.each([
      ["bonded", "success"],
      ["activating", "warning"],
    ] as const)("gives a %s delegation the %s appearance", (status, appearance) => {
      const { props } = getProps(accountWith({ delegations: [delegation({ status })] }));

      expect(props.rows[0]?.status?.appearance).toBe(appearance);
    });

    it.each([
      ["withdrawable", "error"],
      ["deactivating", "warning"],
    ] as const)("gives a %s unbonding the %s appearance", (status, appearance) => {
      const { props } = getProps(accountWith({ unbondings: [unbonding({ status })] }));

      expect(props.rows[0]?.status?.appearance).toBe(appearance);
    });

    it("only explains the active state with the active tooltip", () => {
      const { props } = getProps(
        accountWith({ delegations: [delegation()], unbondings: [unbonding()] }),
      );
      const [active, inactive] = props.rows;

      expect(active?.status?.tooltip).toBeDefined();
      expect(active?.status?.tooltip).not.toBe(inactive?.status?.tooltip);
    });
  });

  describe("row actions", () => {
    it.each<[string, string, Parameters<typeof accountWith>[0]]>([
      ["activate", "MODAL_SOLANA_DELEGATION_ACTIVATE", { unbondings: [unbonding()] }],
      [
        "deactivate",
        "MODAL_SOLANA_DELEGATION_DEACTIVATE",
        { delegations: [delegation({ positionId: "stake-deactivate" })] },
      ],
      [
        "reactivate",
        "MODAL_SOLANA_DELEGATION_REACTIVATE",
        { unbondings: [unbonding({ status: "deactivating", withdrawableAmount: undefined })] },
      ],
    ])("offers %s as the %s modal", (_action, modal, stakes) => {
      const { props } = getProps(accountWith(stakes));

      expect(props.rows[0]?.actions.map(action => action.id)).toContain(modal);
    });

    it("offers withdraw next to the state action when something is withdrawable", () => {
      const { props } = getProps(accountWith({ unbondings: [unbonding()] }));

      expect(props.rows[0]?.actions.map(action => action.id)).toEqual([
        "MODAL_SOLANA_DELEGATION_WITHDRAW",
        "MODAL_SOLANA_DELEGATION_ACTIVATE",
      ]);
    });

    it("offers no action for a stake without position id", () => {
      const { props } = getProps(
        accountWith({ delegations: [delegation({ positionId: undefined })] }),
      );

      expect(props.rows[0]?.actions).toEqual([]);
    });

    it("opens the action modal with the account and the stake of the selected row", () => {
      const account = accountWith({
        delegations: [
          delegation({ positionId: "stake-big", amount: SOL(3) }),
          delegation({ positionId: "stake-small", amount: SOL(1) }),
        ],
      });
      const { props, dispatch } = getProps(account);

      act(() => props.onSelectRowAction("stake-small", "MODAL_SOLANA_DELEGATION_DEACTIVATE"));

      expect(dispatch).toHaveBeenCalledTimes(1);
      expect(dispatch).toHaveBeenCalledWith(
        openModal("MODAL_SOLANA_DELEGATION_DEACTIVATE", {
          account,
          stakeWithMeta: expect.objectContaining({
            stake: expect.objectContaining({ positionId: "stake-small" }),
          }),
        }),
      );
    });

    it.each([
      "MODAL_SOLANA_DELEGATION_ACTIVATE",
      "MODAL_SOLANA_DELEGATION_REACTIVATE",
      "MODAL_SOLANA_DELEGATION_DEACTIVATE",
      "MODAL_SOLANA_DELEGATION_WITHDRAW",
    ] as const)("dispatches the %s modal", modal => {
      const account = accountWith({ delegations: [delegation()] });
      const { props, dispatch } = getProps(account);

      act(() => props.onSelectRowAction("stake-bonded", modal));

      expect(dispatch).toHaveBeenCalledWith(
        openModal(modal, { account, stakeWithMeta: expect.anything() }),
      );
    });

    it("does nothing when the selected row no longer exists", () => {
      const { props, dispatch } = getProps(accountWith({ delegations: [delegation()] }));

      act(() => props.onSelectRowAction("unknown", "MODAL_SOLANA_DELEGATION_WITHDRAW"));

      expect(dispatch).not.toHaveBeenCalled();
    });
  });

  describe("View details", () => {
    afterEach(() => {
      const { result, unmount } = renderHook(() => useShownStakePosition());
      const { request } = result.current;
      if (request) act(() => abandonStakePosition(request.id));
      unmount();
    });

    it("comes first in the row actions once the flag opens the account page entry", () => {
      const { props } = getProps(
        accountWith({ delegations: [delegation()], unbondings: [unbonding()] }),
        ACCOUNT_PAGE_ON,
      );

      expect(props.rows.map(row => row.actions.map(action => action.label))).toEqual([
        ["View details", "Deactivate"],
        ["View details", "Withdraw", "Activate"],
      ]);
    });

    it("opens the stake position dialog for the row, and no legacy modal", () => {
      const account = accountWith({ delegations: [delegation()] });
      const { props, dispatch } = getProps(account, ACCOUNT_PAGE_ON);
      const shown = renderHook(() => useShownStakePosition());
      const [viewDetails] = props.rows[0]?.actions ?? [];

      act(() => props.onSelectRowAction("stake-bonded", viewDetails?.id ?? ""));

      expect(shown.result.current.request).toMatchObject({
        origin: "account",
        accountId: account.id,
        positionId: "stake-bonded",
      });
      expect(dispatch).not.toHaveBeenCalled();
    });

    it.each([
      ["MODAL_SOLANA_DELEGATION_DEACTIVATE", "deactivate"],
      ["MODAL_SOLANA_DELEGATION_WITHDRAW", "withdraw"],
    ] as const)(
      "opens the stake position dialog on the confirmation of %s, and no legacy modal",
      (modal, intent) => {
        const account = accountWith({ delegations: [delegation()] });
        const { props, dispatch } = getProps(account, ACCOUNT_PAGE_ON);
        const shown = renderHook(() => useShownStakePosition());

        act(() => props.onSelectRowAction("stake-bonded", modal));

        expect(shown.result.current.request).toMatchObject({
          origin: "account",
          accountId: account.id,
          positionId: "stake-bonded",
          intent,
        });
        expect(dispatch).not.toHaveBeenCalled();
      },
    );

    it.each(["MODAL_SOLANA_DELEGATION_ACTIVATE", "MODAL_SOLANA_DELEGATION_REACTIVATE"] as const)(
      "keeps the %s modal while the account page entry is on",
      modal => {
        const account = accountWith({ delegations: [delegation()] });
        const { props, dispatch } = getProps(account, ACCOUNT_PAGE_ON);

        act(() => props.onSelectRowAction("stake-bonded", modal));

        expect(dispatch).toHaveBeenCalledWith(
          openModal(modal, { account, stakeWithMeta: expect.anything() }),
        );
      },
    );

    it.each([
      ["the flag is off", withFlagOverrides({ ptxEarnSolStaking: { enabled: false } })],
      [
        "the flag opens Earn only, as its existing values do",
        withFlagOverrides({ ptxEarnSolStaking: { enabled: true } }),
      ],
    ])("is not offered when %s", (_case, flags) => {
      const { props } = getProps(accountWith({ delegations: [delegation()] }), flags);

      expect(props.rows[0]?.actions.map(action => action.label)).toEqual(["Deactivate"]);
    });

    it.each(['"false"', '"true"', "1"])(
      "is not offered when a remote flag sets accountPage to %s",
      json => {
        const { props } = getProps(
          accountWith({ delegations: [delegation()] }),
          remoteAccountPage(json),
        );

        expect(props.rows[0]?.actions.map(action => action.label)).toEqual(["Deactivate"]);
      },
    );

    it("is not offered on a test network", () => {
      const { props } = getProps(
        accountWith({ delegations: [delegation()] }, new BigNumber(0), "solana_devnet"),
        ACCOUNT_PAGE_ON,
      );

      expect(props.rows[0]?.actions.map(action => action.label)).toEqual(["Deactivate"]);
    });

    it("is not offered for a stake without its stake account address", () => {
      const { props } = getProps(
        accountWith({ delegations: [delegation({ positionId: undefined })] }),
        ACCOUNT_PAGE_ON,
      );

      expect(props.rows[0]?.actions).toEqual([]);
    });
  });

  describe("header and empty state", () => {
    it("opens the delegate modal from the header action", () => {
      const account = accountWith({ delegations: [delegation()] });
      const { props, dispatch } = getProps(account);

      act(() => props.onSelectHeaderAction("delegate"));

      expect(dispatch).toHaveBeenCalledWith(openModal("MODAL_SOLANA_DELEGATE", { account }));
    });

    it("opens the rewards info modal from the empty state", () => {
      const account = accountWith({}, SOL(1));
      const { props, dispatch } = getProps(account);

      act(() => props.onStartDelegating());

      expect(dispatch).toHaveBeenCalledWith(openModal("MODAL_SOLANA_REWARDS_INFO", { account }));
    });

    it("sends the header action to Earn while ptxEarnSolStaking is on", () => {
      const account = accountWith({ delegations: [delegation()] });
      const { props, dispatch } = getProps(
        account,
        withFlagOverrides({ ptxEarnSolStaking: { enabled: true } }),
      );

      act(() => props.onSelectHeaderAction("delegate"));

      expect(mockNavigateToStakeForAccount).toHaveBeenCalledWith(
        account,
        undefined,
        expect.objectContaining({ source: "Account" }),
      );
      expect(dispatch).not.toHaveBeenCalled();
    });

    it("sends the empty state to Earn while ptxEarnSolStaking is on", () => {
      const account = accountWith({}, SOL(1));
      const { props, dispatch } = getProps(
        account,
        withFlagOverrides({ ptxEarnSolStaking: { enabled: true } }),
      );

      act(() => props.onStartDelegating());

      expect(mockNavigateToStakeForAccount).toHaveBeenCalledTimes(1);
      expect(dispatch).not.toHaveBeenCalled();
    });

    it("keeps the native modals while ptxEarnSolStaking is off", () => {
      const { props } = getProps(accountWith({}, SOL(1)));

      act(() => props.onStartDelegating());

      expect(mockNavigateToStakeForAccount).not.toHaveBeenCalled();
    });

    it("opens the Solana staking page from the learn more link", () => {
      const { props } = getProps(accountWith({}, SOL(1)));

      props.onLearnMore?.();

      expect(openURL).toHaveBeenCalledWith(urls.solana.staking);
    });
  });

  describe("validator link", () => {
    it("opens the validator website when the metadata carries one", () => {
      metaFor({ "vote-bonded": { url: "https://validator.example" } });
      const { props } = getProps(accountWith({ delegations: [delegation()] }));

      props.onOpenValidator?.("stake-bonded");

      expect(openURL).toHaveBeenCalledWith("https://validator.example");
    });

    it("opens the localized Ledger validator page for the Ledger validator", () => {
      metaFor({ "vote-bonded": { url: urls.ledgerValidator } });
      const { props } = getProps(accountWith({ delegations: [delegation()] }));

      props.onOpenValidator?.("stake-bonded");

      expect(openURL).toHaveBeenCalledTimes(1);
      expect(openURL).toHaveBeenCalledWith(expect.stringContaining("ledger.com/"));
    });

    it("falls back to the address explorer when the validator has no website", () => {
      const { props } = getProps(accountWith({ delegations: [delegation()] }));

      props.onOpenValidator?.("stake-bonded");

      expect(openURL).toHaveBeenCalledWith(expect.stringContaining("vote-bonded"));
    });

    it("opens nothing for a stake without validator", () => {
      const { props } = getProps(
        accountWith({ unbondings: [unbonding({ validatorAddress: "" })] }),
      );

      props.onOpenValidator?.("stake-inactive");

      expect(openURL).not.toHaveBeenCalled();
    });

    it("opens nothing for an unknown row", () => {
      const { props } = getProps(accountWith({ delegations: [delegation()] }));

      props.onOpenValidator?.("unknown");

      expect(openURL).not.toHaveBeenCalled();
    });
  });
});
