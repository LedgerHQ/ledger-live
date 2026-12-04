import React from "react";
import { http, HttpResponse } from "msw";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { cardanoDefaults } from "@ledgerhq/coin-cardano/config";
import { getCardanoAccountFixture } from "@ledgerhq/coin-cardano/fixtures/accounts";
import type { TransactionStatus } from "@ledgerhq/live-common/generated/types";
import type { TFunction } from "i18next";
import { render, screen, waitFor } from "tests/testSetup";
import { server } from "tests/server";
import ValidatorField from "../fields/ValidatorField";

const POOL = {
  poolId: "a314a18528d00c5fbd067ecb4a212cf2f307c83d2c08f44a11ebebf6",
  name: "Ledger by Figment 1",
  ticker: "LBF1",
  website: "https://www.ledger.com/coin/staking/cardano",
  cost: "170.0",
  margin: "6",
  pledge: "9.82",
  liveStake: "40.22",
  retiredEpoch: 618,
};

// The pool search behind Show all is out of scope here, as in the delegation flow test.
jest.mock("@ledgerhq/live-common/families/cardano/react", () => ({
  useCardanoFamilyPools: jest.fn(() => ({
    pools: [POOL],
    searchQuery: "",
    setSearchQuery: jest.fn(),
    onScrollEndReached: jest.fn(),
    isSearching: false,
    isPaginating: false,
  })),
}));

const account = getCardanoAccountFixture({ delegation: undefined });

function serveLedgerPoolDetails(pools: (typeof POOL)[]) {
  server.use(http.get("*/v1/pool/detail", () => HttpResponse.json({ pools })));
}

function renderField(onChangeValidator = jest.fn()) {
  render(
    <ValidatorField
      t={((key: string) => key) as unknown as TFunction}
      account={account}
      status={{ errors: {}, warnings: {} } as unknown as TransactionStatus}
      onChangeValidator={onChangeValidator}
      selectedPoolId=""
    />,
  );
  return onChangeValidator;
}

describe("Cardano ValidatorField", () => {
  let savedProvider: typeof LiveConfig.instance.provider;

  beforeEach(() => {
    savedProvider = LiveConfig.instance.provider;
    LiveConfig.setProvider({
      getValueByKey: (key: string) =>
        key === `config_currency_${account.currency.id}`
          ? { ...cardanoDefaults.cardano_testnet, staking: { ledgerValidators: [POOL.poolId] } }
          : undefined,
    });
  });

  afterEach(() => {
    LiveConfig.instance.provider = savedProvider;
  });

  it("should offer Show all when there is a single Ledger pool and no delegation", async () => {
    serveLedgerPoolDetails([POOL]);

    const onChangeValidator = renderField();

    await waitFor(() =>
      expect(onChangeValidator).toHaveBeenCalledWith(expect.objectContaining(POOL)),
    );
    expect(screen.getByText("Show all")).toBeVisible();
  });

  it("should select nothing when the Ledger pools come back without details", async () => {
    let answered = false;
    server.use(
      http.get("*/v1/pool/detail", () => {
        answered = true;
        return HttpResponse.json({ pools: [] });
      }),
    );

    const onChangeValidator = renderField();

    await waitFor(() => expect(answered).toBe(true));
    await waitFor(() => expect(screen.getByText("Show all")).toBeVisible());
    expect(onChangeValidator).not.toHaveBeenCalled();
    expect(screen.queryByTestId(`validator-row-${POOL.poolId}`)).not.toBeInTheDocument();
  });
});
