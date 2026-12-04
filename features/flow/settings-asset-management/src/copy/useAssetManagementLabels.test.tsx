import { renderHook } from "@testing-library/react";
import { I18nWrapper } from "../__tests__/i18nWrapper";
import { useAssetManagementLabels } from "./useAssetManagementLabels";

const renderLabels = () =>
  renderHook(() => useAssetManagementLabels(), { wrapper: I18nWrapper }).result.current;

describe("useAssetManagementLabels", () => {
  it("gives the wording of every row", () => {
    const labels = renderLabels();

    expect(labels.hideEmptyTokenAccounts).toEqual({
      title: "Hide empty accounts",
      description: "Hide accounts with zero balance.",
    });
    expect(labels.filterTokenOperationsZeroAmount.title).toBe("Hide transactions if value is 0");
    expect(labels.hiddenTokens).toMatchObject({
      title: "Hidden assets",
      manage: "Manage",
      sheetTitle: "Hidden assets",
      sheetDescription: "Remove an asset to display it in Ledger Wallet.",
      empty: "You have no hidden assets.",
    });
  });

  it("names the asset in the action that shows it again", () => {
    expect(renderLabels().hiddenTokens.showToken("Tether USD")).toBe("Show Tether USD");
  });
});
