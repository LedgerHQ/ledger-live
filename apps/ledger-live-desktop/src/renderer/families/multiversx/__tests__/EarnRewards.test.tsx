import React from "react";
import BigNumber from "bignumber.js";
import invariant from "invariant";
import type { UserEvent } from "@testing-library/user-event";
import type {
  MultiversXAccount,
  MultiversXDelegation,
} from "@ledgerhq/live-common/families/multiversx/types";
import { http, HttpResponse, server } from "tests/server";
import { render, screen, waitFor } from "tests/testSetup";
import { isModalOpened } from "~/renderer/reducers/modals";
import { makeDelegation, makeMultiversXAccount, ONE_EGLD } from "../__mocks__/account.mock";
import { PROVIDERS, PROVIDERS_URL } from "../__mocks__/providers.mock";
import EarnRewards from "../EarnRewards";

const PROVIDERS_MAX_AGE = 30 * 60 * 1000;

const getRealNow = Date.now.bind(Date);
let clockOffset = 0;
let releaseProviders: (() => void) | undefined;

const loadProviders = async () => {
  await waitFor(() => expect(releaseProviders).toBeDefined());
  releaseProviders?.();
};

const makeDelegableAccount = (delegations: MultiversXDelegation[]): MultiversXAccount => {
  return {
    ...makeMultiversXAccount(delegations),
    spendableBalance: new BigNumber(ONE_EGLD).times(2),
  };
};

const renderEarnRewards = (account: MultiversXAccount) => {
  invariant(EarnRewards, "the multiversx family exposes no AccountBodyHeader");
  return render(<EarnRewards account={account} parentAccount={null} />);
};

const clickManageAction = async (user: UserEvent, label: string) => {
  await user.click(screen.getByText("Manage"));
  // The header has its own "Claim rewards" button: the menu item renders after it.
  const matches = await screen.findAllByText(label);
  await user.click(matches[matches.length - 1]);
};

describe("MultiversX EarnRewards", () => {
  beforeEach(() => {
    // The providers are cached per currency: each test moves the clock past that cache.
    clockOffset += PROVIDERS_MAX_AGE + 1;
    releaseProviders = undefined;
    jest.spyOn(Date, "now").mockImplementation(() => getRealNow() + clockOffset);
    server.use(
      http.get(PROVIDERS_URL, async () => {
        await new Promise<void>(resolve => {
          releaseProviders = resolve;
        });
        return HttpResponse.json(PROVIDERS);
      }),
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps Earn rewards disabled until the validators load", async () => {
    renderEarnRewards(makeDelegableAccount([]));

    const earnRewards = screen.getByRole("button", { name: "Earn rewards" });
    expect(earnRewards).toBeDisabled();

    await loadProviders();
    await waitFor(() => expect(earnRewards).toBeEnabled());
  });

  it("keeps Delegate and Claim rewards disabled until the validators load", async () => {
    renderEarnRewards(makeDelegableAccount([makeDelegation()]));

    const delegate = screen.getByRole("button", { name: "Delegate" });
    const claimRewards = screen.getByRole("button", { name: "Claim rewards" });
    expect(delegate).toBeDisabled();
    expect(claimRewards).toBeDisabled();

    await loadProviders();
    await waitFor(() => expect(delegate).toBeEnabled());
    expect(claimRewards).toBeEnabled();
  });

  it.each([
    ["Undelegate", "MODAL_MULTIVERSX_UNDELEGATE"],
    ["Claim rewards", "MODAL_MULTIVERSX_CLAIM_REWARDS"],
  ] as const)("opens a delegation's %s only once the validators load", async (label, modal) => {
    const { store, user } = renderEarnRewards(makeDelegableAccount([makeDelegation()]));

    await clickManageAction(user, label);
    expect(isModalOpened(store.getState(), modal)).toBe(false);

    await loadProviders();
    await waitFor(() => expect(screen.getByRole("button", { name: "Delegate" })).toBeEnabled());

    await clickManageAction(user, label);
    expect(isModalOpened(store.getState(), modal)).toBe(true);
  });
});
