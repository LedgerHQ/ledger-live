import { useListHeaderComponents } from "../ListHeaderComponent";
import { BalanceHistoryWithCountervalue, ValueChange } from "@ledgerhq/types-live";
import { CryptoCurrency } from "@domain/entity-currency-crypto";
import { LayoutChangeEvent } from "react-native";
import { ColorPalette } from "@ledgerhq/native-ui";
import * as config from "@ledgerhq/live-common/config/index";
import { CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import type { Account, TokenAccount, Operation } from "@ledgerhq/types-live";
import { ActionButtonEvent } from "~/components/FabActions";
import { useFeature } from "@features/platform-feature-flags";
import * as accountIndex from "@ledgerhq/live-common/account/index";
import { useAccountBridgeOrNull } from "@ledgerhq/live-common/bridge/useAccountBridge";
import type { TFunction } from "i18next";
import { render } from "@testing-library/react-native";
import React from "react";

jest.mock("@ledgerhq/live-common/config/index", () => ({
  __esModule: true,
  ...jest.requireActual("@ledgerhq/live-common/config/index"),
}));

jest.mock("@ledgerhq/live-common/account/index", () => {
  const actual = jest.requireActual("@ledgerhq/live-common/account/index");
  const mocked: Record<string, unknown> = { __esModule: true };
  for (const key of Object.keys(actual)) {
    let value: unknown;
    let assigned = false;
    Object.defineProperty(mocked, key, {
      configurable: true,
      enumerable: true,
      get: () => (assigned ? value : actual[key]),
      set: v => {
        value = v;
        assigned = true;
      },
    });
  }
  return mocked;
});

jest.mock("@features/platform-feature-flags", () => ({
  ...jest.requireActual("@features/platform-feature-flags"),
  useFeature: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridgeOrNull: jest.fn(),
}));

const mockIsAccountEmpty = jest.fn();
const mockIsEditableOperation = jest.fn();
const mockIsStuckOperation = jest.fn();
(useAccountBridgeOrNull as jest.Mock).mockReturnValue({
  isAccountEmpty: mockIsAccountEmpty,
  isEditableOperation: mockIsEditableOperation,
  isStuckOperation: mockIsStuckOperation,
});

describe("Testing ListHeaderComponent Component", () => {
  describe("Testing disable delegation flag", () => {
    const ACCOUNT = {
      currency: {
        family: "bitcoin",
      } as CryptoCurrency,
      pendingOperations: [] as Operation[],
    } as Account;

    beforeEach(() => {
      jest.clearAllMocks();

      (useFeature as jest.Mock).mockReturnValue(undefined);
      jest
        .spyOn(accountIndex, "getMainAccount")
        .mockImplementation((account: TokenAccount | Account, _: unknown) => account as Account);

      mockIsAccountEmpty.mockImplementation(() => false);
    });

    const getUseListHeaderComponentsResult = (
      currencyConfig: CurrencyConfig,
      mainActions: ActionButtonEvent[] = [{ label: {} as React.ReactNode } as ActionButtonEvent],
      readiness?: Account["readiness"],
    ) => {
      let hookResult: ReturnType<typeof useListHeaderComponents> | undefined;

      const TestComponent = () => {
        hookResult = useListHeaderComponents({
          account: readiness ? { ...ACCOUNT, readiness } : ACCOUNT,
          currency: {} as CryptoCurrency,
          currencyConfig,
          countervalueAvailable: false,
          useCounterValue: false,
          range: "all",
          history: {} as BalanceHistoryWithCountervalue,
          countervalueChange: {} as ValueChange,
          cryptoChange: {} as ValueChange,
          counterValueCurrency: {} as CryptoCurrency,
          onAccountPress: () => {},
          onSwitchAccountCurrency: () => {},
          onAccountCardLayout: (_event: LayoutChangeEvent) => {},
          colors: {
            background: {
              main: "#fff",
            },
          } as ColorPalette,
          mainActions,
          secondaryActions: [
            {
              label: {} as React.ReactNode,
            } as ActionButtonEvent,
          ],
          t: (() => "") as unknown as TFunction,
        });

        return null;
      };

      render(<TestComponent />);

      if (!hookResult) {
        throw new Error("Unable to retrieve useListHeaderComponents result");
      }

      return hookResult;
    };

    it("should not render AccountBalanceHeader for a family without one", () => {
      const { listHeaderComponents } = getUseListHeaderComponentsResult(
        {} as unknown as CurrencyConfig,
      );

      expect(listHeaderComponents[7]).toBeFalsy();
    });

    it("should generate account earn header component when we do not disable delegation", () => {
      const { listHeaderComponents } = getUseListHeaderComponentsResult({
        disableDelegation: false,
      } as unknown as CurrencyConfig);

      expect(listHeaderComponents[8]).toBeDefined();
    });

    it("should generate account earn header component when disable delegation is not configured", () => {
      jest
        .spyOn(config, "getCurrencyConfiguration")
        .mockReturnValue({} as unknown as CurrencyConfig);

      const { listHeaderComponents } = getUseListHeaderComponentsResult(
        {} as unknown as CurrencyConfig,
      );

      expect(listHeaderComponents[8]).toBeDefined();
    });

    it("should not generate account earn header component when we disable delegation", () => {
      const { listHeaderComponents } = getUseListHeaderComponentsResult({
        disableDelegation: true,
      } as unknown as CurrencyConfig);

      expect(listHeaderComponents[8]).toBeUndefined();
    });

    const findByKey = (components: React.ReactNode[], key: string) =>
      components.find(c => React.isValidElement(c) && c.key === key);

    it("renders the geo restriction banner for a restricted account", () => {
      const { listHeaderComponents } = getUseListHeaderComponentsResult(
        {} as unknown as CurrencyConfig,
        undefined,
        { ready: false, reason: "geoRestricted" },
      );

      expect(findByKey(listHeaderComponents, "AccountGeoRestrictionBanner")).toBeTruthy();
    });

    it.each([
      ["ready", { ready: true }],
      ["without readiness", undefined],
      ["waiting for activation", { ready: false, reason: "activationRequired" }],
    ])("does not render the geo restriction banner for an account %s", (_label, readiness) => {
      const { listHeaderComponents } = getUseListHeaderComponentsResult(
        {} as unknown as CurrencyConfig,
        undefined,
        readiness,
      );

      expect(findByKey(listHeaderComponents, "AccountGeoRestrictionBanner")).toBeFalsy();
    });

    it("renders the quick actions section when there are main actions", () => {
      const { listHeaderComponents } = getUseListHeaderComponentsResult(
        {} as unknown as CurrencyConfig,
      );

      expect(findByKey(listHeaderComponents, "FabAccountMainActions")).toBeTruthy();
    });

    it("hides the quick actions section when there are no main actions (e.g. HyperCore)", () => {
      const { listHeaderComponents } = getUseListHeaderComponentsResult(
        {} as unknown as CurrencyConfig,
        [],
      );

      expect(findByKey(listHeaderComponents, "FabAccountMainActions")).toBeFalsy();
    });
  });
});
