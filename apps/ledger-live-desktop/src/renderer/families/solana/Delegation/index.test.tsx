import React from "react";
import BigNumber from "bignumber.js";
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
  within,
  withFlagOverrides,
} from "tests/testSetup";
import { HttpResponse, http, server } from "tests/server";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { SolanaAccount } from "@ledgerhq/live-common/families/solana/types";
import type { StakingDelegation, StakingUnbonding } from "@ledgerhq/types-live";
import { abandonStakePosition, useShownStakePosition } from "@features/flow-stake-position";
import Delegations from ".";

const VALIDATORS_URL = "https://earn.api.live.ledger.com/v0/network/solana/validator-details";
const VALIDATORS_SUMMARY_URL = "https://earn.api.live.ledger.com/figment/solana/validators_summary";
const DEVNET_RPC_URL = "https://api.devnet.solana.com";

const endpoints = {
  validators: jest.fn<Response, [{ request: Request }]>(),
  summary: jest.fn<Response, [{ request: Request }]>(),
  devnetRpc: jest.fn<Response | Promise<Response>, [{ request: Request }]>(),
};

const SOL = 1_000_000_000;
const STAKE_ACCOUNT = "FakeStake111111111111111111111111111111111";
const VOTE_ACCOUNT = "FakeVote1111111111111111111111111111111111";
const VALIDATOR_NAME = "Fixture Validator";

const delegation: StakingDelegation = {
  positionId: STAKE_ACCOUNT,
  validatorAddress: VOTE_ACCOUNT,
  amount: new BigNumber(2 * SOL),
  activeAmount: new BigNumber(2 * SOL),
  inactiveAmount: new BigNumber(0),
  withdrawableAmount: new BigNumber(0),
  pendingRewards: new BigNumber(0),
  status: "bonded",
};

const deactivating: StakingUnbonding = {
  positionId: "FakeStake222222222222222222222222222222222",
  validatorAddress: VOTE_ACCOUNT,
  amount: new BigNumber(SOL),
  withdrawableAmount: new BigNumber(0),
  completionDate: new Date(0),
  status: "deactivating",
};

function solanaAccount(currencyId = "solana"): SolanaAccount {
  return {
    ...genAccount(`solana-delegations-${currencyId}`, {
      currency: getCryptoCurrencyById(currencyId),
      operationsSize: 0,
    }),
    stakingResources: {
      delegations: [delegation],
      redelegations: [],
      unbondings: [deactivating],
      delegatedBalance: new BigNumber(2 * SOL),
      pendingRewardsBalance: new BigNumber(0),
      unbondingBalance: new BigNumber(SOL),
    },
  };
}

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

function renderDelegations(
  account: SolanaAccount,
  initialState: ReturnType<typeof withFlagOverrides> = ACCOUNT_PAGE_ON,
) {
  const view = render(<Delegations account={account} />, { initialState });
  const shown = renderHook(() => useShownStakePosition(), { store: view.store });
  return { ...view, shown };
}

const manageButtons = () => screen.getAllByRole("button", { name: "Manage" });

/** The actions of the menu that is open: Tippy gives its popup the tooltip role. */
const menuActions = () =>
  within(screen.getByRole("tooltip"))
    .getAllByRole("button")
    .map(button => button.textContent);

describe("solana Delegations", () => {
  beforeEach(() => {
    const { getSolanaValidators } = jest.requireActual("@ledgerhq/coin-solana/validators") as {
      getSolanaValidators: { reset: () => void };
    };
    getSolanaValidators.reset();
    endpoints.validators.mockReset().mockImplementation(() =>
      HttpResponse.json([
        {
          vote_account: VOTE_ACCOUNT,
          name: VALIDATOR_NAME,
          active_stake: 10 * SOL,
          commission: 5,
          total_score: 9,
        },
      ]),
    );
    endpoints.summary.mockReset().mockImplementation(() => HttpResponse.json([]));
    endpoints.devnetRpc.mockReset().mockImplementation(async ({ request }) => {
      const { id } = (await request.json()) as { id: number };
      return HttpResponse.json({ jsonrpc: "2.0", id, result: { current: [], delinquent: [] } });
    });
    server.use(
      http.get(VALIDATORS_URL, endpoints.validators),
      http.get(VALIDATORS_SUMMARY_URL, endpoints.summary),
      http.post(DEVNET_RPC_URL, endpoints.devnetRpc),
    );
  });

  afterEach(() => {
    const { result, unmount } = renderHook(() => useShownStakePosition());
    const { request } = result.current;
    if (request) act(() => abandonStakePosition(request.id));
    unmount();
  });

  it("names each validator from the metadata the validators endpoint gives", async () => {
    renderDelegations(solanaAccount());

    expect(await screen.findAllByText(VALIDATOR_NAME)).toHaveLength(2);
    expect(endpoints.validators).toHaveBeenCalledTimes(1);
  });

  it("lists View details first on every row, once the flag opens the account page entry", async () => {
    const { user } = renderDelegations(solanaAccount());
    const [first, second] = manageButtons();

    await user.click(first);
    expect(menuActions()).toEqual(["View details", "Deactivate"]);
    await user.click(second);
    expect(menuActions()).toEqual(["View details", "Reactivate"]);
  });

  it("opens the position in the stake position dialog, from the account page", async () => {
    const account = solanaAccount();
    const { shown, store, user } = renderDelegations(account);

    await user.click(manageButtons()[0]);
    await user.click(screen.getByRole("button", { name: "View details" }));

    expect(shown.result.current.request).toMatchObject({
      origin: "account",
      accountId: account.id,
      positionId: STAKE_ACCOUNT,
    });
    expect(store.getState().modals.MODAL_SOLANA_DELEGATION_DEACTIVATE?.isOpened).not.toBe(true);
  });

  it("opens the deactivation in the stake position dialog, on its confirmation", async () => {
    const account = solanaAccount();
    const { shown, store, user } = renderDelegations(account);

    await user.click(manageButtons()[0]);
    await user.click(screen.getByRole("button", { name: "Deactivate" }));

    expect(shown.result.current.request).toMatchObject({
      origin: "account",
      accountId: account.id,
      positionId: STAKE_ACCOUNT,
      intent: "deactivate",
    });
    expect(store.getState().modals.MODAL_SOLANA_DELEGATION_DEACTIVATE?.isOpened).not.toBe(true);
  });

  it("keeps the legacy modal of Reactivate", async () => {
    const { store, user } = renderDelegations(solanaAccount());

    await user.click(manageButtons()[1]);
    await user.click(screen.getByRole("button", { name: "Reactivate" }));

    expect(store.getState().modals.MODAL_SOLANA_DELEGATION_REACTIVATE).toMatchObject({
      isOpened: true,
    });
  });

  it.each([
    ["the flag is off", withFlagOverrides({ ptxEarnSolStaking: { enabled: false } })],
    [
      "the flag opens Earn only, as its existing values do",
      withFlagOverrides({ ptxEarnSolStaking: { enabled: true } }),
    ],
    [
      "the account page param is off",
      withFlagOverrides({
        ptxEarnSolStaking: { enabled: true, params: { accountPage: false } },
      }),
    ],
  ])("lists no View details when %s", async (_case, initialState) => {
    const { user } = renderDelegations(solanaAccount(), initialState);

    await user.click(manageButtons()[0]);

    expect(menuActions()).toEqual(["Deactivate"]);
  });

  it.each(['"false"', '"true"', "1"])(
    "lists no View details when a remote flag sets accountPage to %s",
    async json => {
      const { user } = renderDelegations(solanaAccount(), remoteAccountPage(json));

      await user.click(manageButtons()[0]);

      expect(menuActions()).toEqual(["Deactivate"]);
    },
  );

  it("lists no View details on a test network", async () => {
    const { user } = renderDelegations(solanaAccount("solana_devnet"));

    await user.click(manageButtons()[0]);

    expect(menuActions()).toEqual(["Deactivate"]);
    await waitFor(() => expect(endpoints.devnetRpc).toHaveBeenCalled());
  });
});
