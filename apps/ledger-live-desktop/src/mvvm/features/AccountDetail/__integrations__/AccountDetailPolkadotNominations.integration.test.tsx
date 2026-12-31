import React from "react";
import BigNumber from "bignumber.js";
import { Route, Routes } from "react-router";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { render, screen, within, withFlagOverrides } from "tests/testSetup";
import { importLLDCoinFamily } from "~/renderer/families";
import { getAccountUrl } from "~/renderer/utils";
import AccountDetailRoute from "../AccountDetailRoute";

jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/react/index"),
  SyncOneAccountOnMount: () => null,
}));

const NOMINATIONS = "account-detail-polkadot-nominations";
const BALANCES = "account-detail-polkadot-balance-summary";
const VALIDATOR = "1pvalidatoraddress";

jest.mock("@ledgerhq/live-common/families/polkadot/react", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/polkadot/react"),
  usePolkadotPreloadData: () => ({
    validators: [{ address: "1pvalidatoraddress", identity: "Validator One" }],
    staking: { electionClosed: true },
    minimumBondBalance: "0",
  }),
  usePolkadotStakingProgress: () => ({ electionClosed: true }),
  usePolkadotMinimumBondBalance: () => new (jest.requireActual("bignumber.js").default)(0),
}));

const polkadotAccount = {
  ...genAccount("account-detail-polkadot", {
    currency: getCryptoCurrencyById("polkadot"),
    operationsSize: 2,
  }),
  balance: new BigNumber(1_000_000_000_000),
  spendableBalance: new BigNumber(500_000_000_000),
  polkadotResources: {
    controller: null,
    stash: null,
    nonce: 0,
    numSlashingSpans: 0,
    lockedBalance: new BigNumber(400_000_000_000),
    unlockingBalance: new BigNumber(0),
    unlockedBalance: new BigNumber(0),
    nominations: [{ address: VALIDATOR, status: "active", value: new BigNumber(1_000_000_000) }],
    unlockings: [],
  },
};

function renderAccount(enabled: boolean) {
  return render(
    <Routes>
      <Route path="/account/:id/*" element={<AccountDetailRoute />} />
    </Routes>,
    {
      initialRoute: getAccountUrl(polkadotAccount.id),
      initialState: {
        ...withFlagOverrides({ accountDetail: { enabled } }),
        accounts: [polkadotAccount],
      },
    },
  );
}

describe("AccountDetail Polkadot nominations", () => {
  beforeAll(async () => {
    await Promise.all([importLLDCoinFamily("polkadot"), getAccountBridge(polkadotAccount)]);
  });

  it("shows the nominations and balances", async () => {
    renderAccount(true);

    const nominations = await screen.findByTestId(NOMINATIONS);
    expect(within(nominations).getByText("Validator One")).toBeVisible();
    expect(screen.getByTestId(BALANCES)).toBeVisible();
  });
});
