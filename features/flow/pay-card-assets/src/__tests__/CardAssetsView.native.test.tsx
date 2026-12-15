import React from "react";
import { act, fireEvent, render, screen, userEvent } from "@testing-library/react-native";
import { TooltipContent } from "@ledgerhq/lumen-ui-rnative";
import { SortableList } from "../components/SortableList/SortableList";
import { CardAssetsManageDrawer } from "../CardAssetsManageDrawer";
import { CardAssetsView } from "../CardAssetsView";
import { CARD_ASSETS_COPY, I18nWrapper } from "./i18nWrapper";
import type { CardAssetsViewModel } from "../types";

const NAV_BAR_INSET = 48;
const CONTENT_BOTTOM_SPACING = 24;

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 48, left: 0, right: 0 }),
}));

jest.mock("../components/SortableList/SortableList", () =>
  jest.requireActual("../testing/moduleMock"),
);
jest.mock("../components/SortableList/SortableListItemShadow", () =>
  jest.requireActual("../testing/moduleMock"),
);

const usdc = {
  id: "w-usdc",
  currency: "usdc",
  network: "ethereum",
  name: "USD Coin",
  ticker: "USDC",
  ledgerId: "ethereum/erc20/usd__coin",
  cryptoAmount: "125.40 USDC",
  countervalue: "$125.40",
  countervalueAmount: 125.4,
};

const ready: CardAssetsViewModel = {
  isVisible: true,
  status: "ready",
  rows: [usdc],
  dialogState: "closed",
  selectedAsset: null,
  selectedAssetTransactions: [],
  dialogCopy: {
    topUp: "Top up",
    withdraw: "Withdraw",
    transactions: "Transactions",
    withdrawTitle: "You will be redirected to Monavate",
    withdrawDescription: "Withdraw funds from your Monavate account to your Ledger wallet address.",
    continue: "Continue",
  },
  onOpenAsset: jest.fn(),
  onDialogClose: jest.fn(),
  onTopUpAsset: jest.fn(),
  onOpenWithdraw: jest.fn(),
  onWithdrawClose: jest.fn(),
  onShowHistory: jest.fn(),
  onWithdrawContinue: jest.fn(),
  onManageAssets: jest.fn(),
  onRetry: jest.fn(),
  onAddAsset: jest.fn(),
  onMoveAsset: jest.fn(),
  reorderingAssetIds: new Set(),
};

describe("CardAssetsView (native)", () => {
  it("should name each wallet and show what it holds and what that is worth", () => {
    render(<CardAssetsView {...ready} />, { wrapper: I18nWrapper });

    expect(screen.getByText(CARD_ASSETS_COPY.title)).toBeVisible();
    expect(screen.getByText("USD Coin")).toBeVisible();
    expect(screen.getByText("USDC")).toBeVisible();
    expect(screen.getByText("125.40 USDC")).toBeVisible();
    expect(screen.getByTestId("card-asset-countervalue-w-usdc")).toHaveTextContent("$125.40");
  });

  it("should reserve the countervalue line while a wallet cannot be priced", () => {
    render(<CardAssetsView {...ready} rows={[{ ...usdc, countervalue: null }]} />, {
      wrapper: I18nWrapper,
    });

    expect(screen.getByText("125.40 USDC")).toBeVisible();
    expect(screen.getByTestId("card-asset-countervalue-w-usdc")).toBeVisible();
  });

  it("should give each wallet its own counter value", () => {
    render(
      <CardAssetsView
        {...ready}
        rows={[
          usdc,
          {
            id: "w-btc",
            currency: "btc",
            network: "bitcoin",
            name: "Bitcoin",
            ticker: "BTC",
            ledgerId: "bitcoin",
            cryptoAmount: "0.5 BTC",
            countervalue: "$9,900.00",
            countervalueAmount: 9900,
          },
        ]}
      />,
      { wrapper: I18nWrapper },
    );

    expect(screen.getByTestId("card-asset-countervalue-w-usdc")).toHaveTextContent("$125.40");
    expect(screen.getByTestId("card-asset-countervalue-w-btc")).toHaveTextContent("$9,900.00");
  });

  it("should render nothing when the card is not signed in", () => {
    render(<CardAssetsView {...ready} isVisible={false} />, {
      wrapper: I18nWrapper,
    });

    expect(screen.queryByText(CARD_ASSETS_COPY.title)).not.toBeOnTheScreen();
  });

  it("should say so when the read failed", () => {
    render(<CardAssetsView {...ready} status="error" />, {
      wrapper: I18nWrapper,
    });

    expect(screen.getByText(CARD_ASSETS_COPY.errorTitle)).toBeVisible();
    expect(screen.queryByText("125.40 USDC")).not.toBeOnTheScreen();
  });

  it("should say so when the card has no wallets", () => {
    render(<CardAssetsView {...ready} status="empty" rows={[]} />, {
      wrapper: I18nWrapper,
    });

    expect(screen.getByText(CARD_ASSETS_COPY.emptyTitle)).toBeVisible();
  });

  it("should show a skeleton list while the wallets are still loading", () => {
    render(<CardAssetsView {...ready} status="loading" rows={[]} />, {
      wrapper: I18nWrapper,
    });

    expect(screen.getByText(CARD_ASSETS_COPY.title)).toBeVisible();
    expect(screen.getByTestId("card-assets-loading-state")).toBeVisible();
    expect(screen.queryByText(CARD_ASSETS_COPY.emptyTitle)).not.toBeOnTheScreen();
    expect(screen.queryByText(CARD_ASSETS_COPY.errorTitle)).not.toBeOnTheScreen();
  });

  it("should open the selected asset", async () => {
    const user = userEvent.setup();
    const onOpenAsset = jest.fn();
    render(<CardAssetsView {...ready} onOpenAsset={onOpenAsset} />, {
      wrapper: I18nWrapper,
    });

    await user.press(screen.getByText("USD Coin"));

    expect(onOpenAsset).toHaveBeenCalledWith(usdc);
  });

  it("should keep the assets info clear of the navigation bar", () => {
    render(<CardAssetsView {...ready} />, { wrapper: I18nWrapper });

    expect(screen.UNSAFE_getByType(TooltipContent).props.content.props.style).toEqual({
      paddingBottom: NAV_BAR_INSET + CONTENT_BOTTOM_SPACING,
    });
  });

  it("should open asset management", async () => {
    const user = userEvent.setup();
    const onManageAssets = jest.fn();
    render(<CardAssetsView {...ready} onManageAssets={onManageAssets} />, {
      wrapper: I18nWrapper,
    });

    expect(screen.getByTestId("card-assets-info")).toHaveProp(
      "accessibilityLabel",
      CARD_ASSETS_COPY.info,
    );
    await user.press(screen.getByText(CARD_ASSETS_COPY.manage));

    expect(onManageAssets).toHaveBeenCalledTimes(1);
  });

  it("should hide Manage until the asset list is ready", () => {
    const { rerender } = render(<CardAssetsView {...ready} status="loading" rows={[]} />, {
      wrapper: I18nWrapper,
    });
    expect(screen.queryByText(CARD_ASSETS_COPY.manage)).not.toBeOnTheScreen();

    rerender(<CardAssetsView {...ready} status="error" />);
    expect(screen.queryByText(CARD_ASSETS_COPY.manage)).not.toBeOnTheScreen();

    rerender(<CardAssetsView {...ready} status="empty" rows={[]} />);
    expect(screen.queryByText(CARD_ASSETS_COPY.manage)).not.toBeOnTheScreen();

    rerender(<CardAssetsView {...ready} />);
    expect(screen.getByText(CARD_ASSETS_COPY.manage)).toBeVisible();
  });

  it("should show managed assets and add another asset", async () => {
    const user = userEvent.setup();
    const onAddAsset = jest.fn();
    render(
      <CardAssetsManageDrawer
        rows={ready.rows}
        onAddAsset={onAddAsset}
        onMoveAsset={jest.fn()}
        reorderingAssetIds={new Set()}
      />,
      { wrapper: I18nWrapper },
    );

    expect(screen.getByText(CARD_ASSETS_COPY.manageDialogTitle)).toBeVisible();
    expect(screen.getByText(CARD_ASSETS_COPY.manageDialogDescription)).toBeVisible();
    expect(screen.getByText("USD Coin")).toBeVisible();
    expect(screen.getByText(CARD_ASSETS_COPY.addAssetCaption)).toBeVisible();

    await user.press(screen.getByText(CARD_ASSETS_COPY.addAsset));

    expect(onAddAsset).toHaveBeenCalledTimes(1);
  });

  it("should hide the add asset action when the host does not provide it", () => {
    render(
      <CardAssetsManageDrawer
        rows={ready.rows}
        onMoveAsset={jest.fn()}
        reorderingAssetIds={new Set()}
      />,
      { wrapper: I18nWrapper },
    );

    expect(screen.queryByText(CARD_ASSETS_COPY.addAssetCaption)).not.toBeOnTheScreen();
    expect(screen.queryByText(CARD_ASSETS_COPY.addAsset)).not.toBeOnTheScreen();
  });

  it("should move a wallet up in funding order via the handle's accessibility action", () => {
    const onMoveAsset = jest.fn();
    const bitcoin = { ...usdc, id: "w-btc", name: "Bitcoin", ticker: "BTC" };
    render(
      <CardAssetsManageDrawer
        rows={[usdc, bitcoin]}
        onMoveAsset={onMoveAsset}
        reorderingAssetIds={new Set()}
      />,
      { wrapper: I18nWrapper },
    );

    fireEvent(screen.getByTestId("card-asset-reorder-handle-w-btc"), "accessibilityAction", {
      nativeEvent: { actionName: "decrement" },
    });

    expect(onMoveAsset).toHaveBeenCalledWith("w-btc", 0);
  });

  it("should offer the drag handle only when there is another wallet to swap with", () => {
    const bitcoin = { ...usdc, id: "w-btc", name: "Bitcoin", ticker: "BTC" };
    const { rerender } = render(
      <CardAssetsManageDrawer
        rows={[usdc]}
        onMoveAsset={jest.fn()}
        reorderingAssetIds={new Set()}
      />,
      { wrapper: I18nWrapper },
    );

    expect(screen.queryByTestId("card-asset-reorder-handle-w-usdc")).not.toBeOnTheScreen();

    rerender(
      <CardAssetsManageDrawer
        rows={[usdc, bitcoin]}
        onMoveAsset={jest.fn()}
        reorderingAssetIds={new Set()}
      />,
    );

    expect(screen.getByTestId("card-asset-reorder-handle-w-usdc")).toBeVisible();
  });

  it("should move a wallet to where a drag was dropped", () => {
    const onMoveAsset = jest.fn().mockResolvedValue(undefined);
    const bitcoin = { ...usdc, id: "w-btc", name: "Bitcoin", ticker: "BTC" };
    render(
      <CardAssetsManageDrawer
        rows={[usdc, bitcoin]}
        onMoveAsset={onMoveAsset}
        reorderingAssetIds={new Set()}
      />,
      { wrapper: I18nWrapper },
    );

    act(() => {
      screen
        .UNSAFE_getByType(SortableList)
        .props.onReorder({ key: "w-usdc", fromIndex: 0, toIndex: 1 });
    });

    expect(onMoveAsset).toHaveBeenCalledWith("w-usdc", 1);
  });

  it("should hand a refused move back to the list so it rebuilds from the rows", async () => {
    const onMoveAsset = jest.fn().mockResolvedValue(false);
    const bitcoin = { ...usdc, id: "w-btc", name: "Bitcoin", ticker: "BTC" };
    render(
      <CardAssetsManageDrawer
        rows={[usdc, bitcoin]}
        onMoveAsset={onMoveAsset}
        reorderingAssetIds={new Set()}
      />,
      { wrapper: I18nWrapper },
    );

    const answer = screen
      .UNSAFE_getByType(SortableList)
      .props.onReorder({ key: "w-usdc", fromIndex: 0, toIndex: 1 });

    await expect(answer).resolves.toBe(false);
  });

  it("should show the spinner from the drop, before the view model reports the move", () => {
    const bitcoin = { ...usdc, id: "w-btc", name: "Bitcoin", ticker: "BTC" };
    const { rerender } = render(
      <CardAssetsManageDrawer
        rows={[usdc, bitcoin]}
        onMoveAsset={jest.fn()}
        reorderingAssetIds={new Set()}
      />,
      { wrapper: I18nWrapper },
    );
    const { renderItem } = screen.UNSAFE_getByType(SortableList).props;

    rerender(renderItem({ item: usdc, index: 0, isActive: false, isMovePending: true }));

    expect(screen.getByTestId("card-asset-reorder-spinner-w-usdc")).toBeVisible();
    expect(screen.queryByTestId("card-asset-reorder-handle-w-usdc")).not.toBeOnTheScreen();
  });

  it("should swap the dropped wallet's handle for a spinner while its move is in flight", () => {
    const bitcoin = { ...usdc, id: "w-btc", name: "Bitcoin", ticker: "BTC" };
    const { rerender } = render(
      <CardAssetsManageDrawer
        rows={[usdc, bitcoin]}
        onMoveAsset={jest.fn()}
        reorderingAssetIds={new Set(["w-usdc"])}
      />,
      { wrapper: I18nWrapper },
    );

    expect(screen.getByTestId("card-asset-reorder-spinner-w-usdc")).toBeVisible();
    expect(screen.queryByTestId("card-asset-reorder-handle-w-usdc")).not.toBeOnTheScreen();
    expect(screen.getByTestId("card-asset-reorder-handle-w-btc")).toBeVisible();

    rerender(
      <CardAssetsManageDrawer
        rows={[usdc, bitcoin]}
        onMoveAsset={jest.fn()}
        reorderingAssetIds={new Set()}
      />,
    );

    expect(screen.queryByTestId("card-asset-reorder-spinner-w-usdc")).not.toBeOnTheScreen();
    expect(screen.getByTestId("card-asset-reorder-handle-w-usdc")).toBeVisible();
  });
});
