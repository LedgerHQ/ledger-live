import { render, screen } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import type { ReceiveToolAsset } from "../types";
import { Receive } from "./Receive";

const ETHEREUM: ReceiveToolAsset = {
  id: "uuid-eth:ethereum",
  accountUUID: "46bea02b-4aa3-50d5-b8e8-28c7f87ab470",
  assetId: "ethereum",
  label: "Ethereum 1",
  ticker: "ETH",
  currencyId: "ethereum",
  network: "Ethereum",
};

const USDC: ReceiveToolAsset = {
  id: "uuid-eth:ethereum/erc20/usd__coin",
  accountUUID: "46bea02b-4aa3-50d5-b8e8-28c7f87ab470",
  assetId: "ethereum/erc20/usd__coin",
  label: "USD Coin",
  ticker: "USDC",
  currencyId: "ethereum/erc20/usd__coin",
  network: "Ethereum",
  networkId: "ethereum",
};

const renderTool = ({
  enabled = false,
  excludedCurrencyIds = [] as readonly string[],
  assets = [ETHEREUM, USDC] as readonly ReceiveToolAsset[],
  hasSeenVerifyHint = true,
} = {}) => {
  const flag = {
    enabled,
    excludedCurrencyIds,
    setEnabled: jest.fn(),
    setExcludedCurrencyIds: jest.fn(),
  };
  const trigger = {
    assets,
    onReceive: jest.fn(),
    onPickAsset: jest.fn(),
    onOpenDeeplink: jest.fn(),
  };
  const verifyHint = { hasSeen: hasSeenVerifyHint, setHasSeen: jest.fn() };
  render(<Receive flag={flag} trigger={trigger} verifyHint={verifyHint} />);
  return { flag, trigger, verifyHint };
};

describe("Receive", () => {
  it("turns the flag on", async () => {
    const { flag } = renderTool();

    expect(screen.getByRole("heading", { name: "Feature flag" })).toBeVisible();
    await userEvent.click(screen.getByRole("switch", { name: "Enabled" }));
    expect(flag.setEnabled).toHaveBeenCalledWith(true);
  });

  it("applies the excluded currency ids typed in the input", async () => {
    const { flag } = renderTool({ enabled: true, excludedCurrencyIds: ["tron"] });

    const input = screen.getByDisplayValue("tron");
    await userEvent.clear(input);
    await userEvent.type(input, " bitcoin, , tezos ");
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(flag.setExcludedCurrencyIds).toHaveBeenCalledWith(["bitcoin", "tezos"]);
  });

  it("lists every asset with its network", () => {
    renderTool();

    expect(screen.getByText("Ethereum 1")).toBeVisible();
    expect(screen.getByText("USD Coin")).toBeVisible();
    expect(screen.getAllByText("Ethereum")).toHaveLength(2);
  });

  it("opens receive on the tapped asset", async () => {
    const { trigger } = renderTool();

    await userEvent.click(screen.getByRole("button", { name: "USD Coin, Ethereum" }));
    expect(trigger.onReceive).toHaveBeenCalledWith({
      accountUUID: "46bea02b-4aa3-50d5-b8e8-28c7f87ab470",
      assetId: "ethereum/erc20/usd__coin",
    });
  });

  it("opens receive from the asset selection", async () => {
    const { trigger } = renderTool();

    await userEvent.click(screen.getByRole("button", { name: "Pick an asset" }));
    expect(trigger.onPickAsset).toHaveBeenCalledTimes(1);
  });

  it("tells there is no account when the list is empty", () => {
    renderTool({ assets: [] });

    expect(screen.getByText("No account yet: pick an asset to add one.")).toBeVisible();
  });

  it("opens the prefilled receive deeplink", async () => {
    const { trigger } = renderTool();

    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(trigger.onOpenDeeplink).toHaveBeenCalledWith("ledgerwallet://receive?currency=ethereum");
  });

  it("opens the deeplink typed in the input", async () => {
    const { trigger } = renderTool();

    const input = screen.getByDisplayValue("ledgerwallet://receive?currency=ethereum");
    await userEvent.clear(input);
    await userEvent.type(input, "ledgerwallet://receive?currency=bitcoin");
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(trigger.onOpenDeeplink).toHaveBeenCalledWith("ledgerwallet://receive?currency=bitcoin");
  });

  it.each(["", "not-a-url"])("does not open the invalid deeplink %p", async url => {
    const { trigger } = renderTool();

    const input = screen.getByDisplayValue("ledgerwallet://receive?currency=ethereum");
    await userEvent.clear(input);
    await userEvent.paste(url);
    expect(screen.getByText("Not a valid URL.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Open" })).toBeDisabled();
    expect(trigger.onOpenDeeplink).not.toHaveBeenCalled();
  });

  it("shows the deeplink before the receive list, with the verify hint between", () => {
    renderTool();

    expect(screen.getAllByRole("heading").map(heading => heading.textContent)).toEqual([
      "Feature flag",
      "Deeplink",
      "Verify hint",
      "Receive list",
    ]);
  });

  it("shows the verify hint again on the next receive, or marks it as seen", async () => {
    const { verifyHint } = renderTool({ hasSeenVerifyHint: true });
    const hint = screen.getByRole("switch", { name: "Show the hint on the next receive" });

    expect(hint).not.toBeChecked();
    await userEvent.click(hint);
    expect(verifyHint.setHasSeen).toHaveBeenCalledWith(false);
  });
});
