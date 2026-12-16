import React from "react";
import { render, screen, waitFor } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { ASA_ID, asaToken } from "@ledgerhq/live-common/families/algorand/__mocks__/asa.mock";
import { useTokensData } from "@features/platform-currencies";
import { createFixtureAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import type { AlgorandAccount } from "@ledgerhq/live-common/families/algorand/types";
import { mockDomMeasurements } from "LLD/features/__tests__/shared";
import { AFTER_ONBOARDING_STATE } from "~/renderer/reducers/settings";
import Body from "../Body";

let mockStepTransaction: unknown;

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

  return {
    __esModule: true,
    default: function useBridgeTransaction(_bridge: unknown, init: () => { transaction: object }) {
      const [state, setState] = useState(init);

      return {
        ...state,
        status: { errors: {}, warnings: {} },
        updateTransaction: (updater: (transaction: object) => object) => {
          setState((current: typeof state) => {
            return { ...current, transaction: updater(current.transaction) };
          });
        },
      };
    },
  };
});
jest.mock("~/renderer/components/Stepper", () => {
  return {
    __esModule: true,
    default: (props: {
      steps: { id: string; component: React.ComponentType<object> }[];
      stepId: string;
      transaction: unknown;
    }) => {
      mockStepTransaction = props.transaction;
      const { component: Step } = props.steps.find(step => step.id === props.stepId)!;

      return <Step {...props} />;
    },
  };
});

const algorandCurrency = getCryptoCurrencyById("algorand");
const account = createFixtureAccount("01", algorandCurrency) as AlgorandAccount;

describe("Algorand OptInFlowModal", () => {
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

    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByText("USDC"));

    await waitFor(() => {
      expect(mockStepTransaction).toMatchObject({
        mode: "optIn",
        assetId: asaToken.id,
        assetReference: ASA_ID,
        assetOwner: account.freshAddress,
        recipient: account.freshAddress,
      });
    });
  });
});
