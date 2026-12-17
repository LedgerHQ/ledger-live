import React from "react";
import { render, screen } from "@tests/test-renderer";
import { http, HttpResponse, server } from "@tests/server";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { createFixtureAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import { ASA_ID, asaToken } from "@ledgerhq/live-common/families/algorand/__mocks__/asa.mock";
import { ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import ValidationSuccess from "./03-ValidationSuccess";

type Props = React.ComponentProps<typeof ValidationSuccess>;

const account = createFixtureAccount("01", getCryptoCurrencyById("algorand"));

const calAsa = {
  id: asaToken.id,
  contract_address: asaToken.contractAddress,
  standard: "asa",
  decimals: 6,
  delisted: false,
  name: asaToken.name,
  ticker: asaToken.ticker,
  units: asaToken.units,
};

const mockNavigation = {
  navigate: jest.fn(),
  getParent: jest.fn(),
} as unknown as Props["navigation"];
const mockRoute = {
  key: "test",
  name: ScreenName.AlgorandOptInValidationSuccess,
  params: {
    accountId: account.id,
    deviceId: "",
    transaction: { family: "algorand", mode: "optIn", assetReference: ASA_ID },
    result: { id: "op", accountId: account.id },
  },
} as unknown as Props["route"];

describe("Algorand OptInFlow - validation success", () => {
  beforeEach(() => {
    server.use(
      http.get("*/v1/tokens", ({ request }) => {
        const id = new URL(request.url).searchParams.get("id");
        return HttpResponse.json(id === asaToken.id ? [calAsa] : []);
      }),
    );
  });

  it("names the ASA the transaction references", async () => {
    render(<ValidationSuccess navigation={mockNavigation} route={mockRoute} />, {
      overrideInitialState: (state: State): State => ({
        ...state,
        accounts: { ...state.accounts, active: [account] },
      }),
    });

    expect(await screen.findByText("USDC asset successfully added!")).toBeVisible();
  });
});
