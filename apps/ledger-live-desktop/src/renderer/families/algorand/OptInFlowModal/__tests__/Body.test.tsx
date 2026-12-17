import React from "react";
import { render, screen, waitFor } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { ASA_ID, asaToken } from "@ledgerhq/live-common/families/algorand/__mocks__/asa.mock";
import { useTokensData } from "@features/platform-currencies";
import { createFixtureAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import type { AlgorandAccount } from "@ledgerhq/live-common/families/algorand/types";
import { mockDomMeasurements } from "LLD/features/__tests__/shared";
import { importLLDCoinFamily } from "~/renderer/families";
import { AFTER_ONBOARDING_STATE } from "~/renderer/reducers/settings";
import Body from "../Body";

let mockTransaction: unknown;

jest.mock("@features/platform-currencies", () => {
  return {
    ...jest.requireActual("@features/platform-currencies"),
    useTokensData: jest.fn(),
  };
});
jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => {
  return {
    useAccountBridge: () => {
      return {
        createTransaction: () => ({ family: "algorand", mode: "send", recipient: "" }),
        updateTransaction: (transaction: object, patch: object) => ({ ...transaction, ...patch }),
      };
    },
  };
});
jest.mock("@ledgerhq/live-common/bridge/useBridgeTransaction", () => {
  const { useState } = jest.requireActual("react");
  const { BigNumber } = jest.requireActual("bignumber.js");

  return {
    __esModule: true,
    default: function useBridgeTransaction(_bridge: unknown, init: () => { transaction: object }) {
      const [state, setState] = useState(init);
      mockTransaction = state.transaction;

      return {
        ...state,
        status: { errors: {}, warnings: {}, estimatedFees: new BigNumber(1000) },
        updateTransaction: (updater: (transaction: object) => object) => {
          setState((current: typeof state) => {
            return { ...current, transaction: updater(current.transaction) };
          });
        },
      };
    },
  };
});
const algorandCurrency = getCryptoCurrencyById("algorand");
const account = createFixtureAccount("01", algorandCurrency) as AlgorandAccount;

describe("Algorand OptInFlowModal", () => {
  beforeAll(async () => {
    await importLLDCoinFamily("algorand");
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockDomMeasurements();
    jest.mocked(useTokensData).mockReturnValue({
      data: { tokens: [asaToken], pagination: { nextCursor: "" } },
    } as unknown as ReturnType<typeof useTokensData>);
  });

  it("prepares an opt-in for the chosen ASA, owned by and sent to the account itself", async () => {
    const { user } = render(
      <Body stepId="assets" onClose={jest.fn()} onChangeStepId={jest.fn()} params={{ account }} />,
      { initialState: { settings: AFTER_ONBOARDING_STATE } },
    );

    await user.click(await screen.findByRole("combobox"));
    await user.click(await screen.findByText("USDC"));

    await waitFor(() => {
      expect(mockTransaction).toMatchObject({
        mode: "optIn",
        assetId: asaToken.id,
        assetReference: ASA_ID,
        assetOwner: account.freshAddress,
        recipient: account.freshAddress,
      });
    });
    expect(screen.getByText(`- ID ${ASA_ID}`)).toBeVisible();
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });
});
