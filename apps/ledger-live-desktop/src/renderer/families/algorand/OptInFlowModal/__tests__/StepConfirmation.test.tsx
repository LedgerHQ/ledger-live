import React from "react";
import { render, screen } from "tests/testSetup";
import { http, HttpResponse, server } from "tests/server";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { createFixtureAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import {
  ASA_ID,
  asaToken,
  calAsa,
} from "@ledgerhq/live-common/families/algorand/__mocks__/asa.mock";
import type { Transaction } from "@ledgerhq/live-common/families/algorand/types";
import type { Operation } from "@ledgerhq/types-live";
import StepConfirmation from "../steps/StepConfirmation";
import type { StepProps } from "../types";

const account = createFixtureAccount("01", getCryptoCurrencyById("algorand"));

describe("Algorand OptInFlowModal - confirmation step", () => {
  beforeEach(() => {
    server.use(
      http.get("*/v1/tokens", ({ request }) => {
        const id = new URL(request.url).searchParams.get("id");
        return HttpResponse.json(id === asaToken.id ? [calAsa] : []);
      }),
    );
  });

  it("should name the chosen ASA when the opt-in is broadcast", async () => {
    const props = {
      account,
      transaction: { family: "algorand", mode: "optIn", assetReference: ASA_ID } as Transaction,
      optimisticOperation: { id: "op", accountId: account.id } as Operation,
      signed: true,
      error: null,
    } as unknown as StepProps;

    render(<StepConfirmation {...props} />);

    expect(await screen.findByText("USDC asset successfully added")).toBeVisible();
  });
});
