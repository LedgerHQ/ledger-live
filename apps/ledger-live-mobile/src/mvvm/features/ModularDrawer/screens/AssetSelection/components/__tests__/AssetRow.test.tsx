import React from "react";
import { render, screen } from "@tests/test-renderer";
import { AssetRow } from "../AssetRow";

const explanation = { title: "Not available", content: "Asset is not available" };

const baseProps = {
  id: "bitcoin",
  name: "Bitcoin",
  ticker: "BTC",
  onClick: jest.fn(),
};

describe("AssetRow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("exposes only the meta-currency testID", () => {
    render(<AssetRow {...baseProps} metaCurrencyId="bitcoin" />);

    expect(screen.getByTestId("asset-item-meta-bitcoin")).toBeVisible();
    expect(screen.queryByTestId("asset-item-BTC")).toBeNull();
  });

  it("has no testID without a meta-currency id", () => {
    render(<AssetRow {...baseProps} />);

    expect(screen.queryByTestId(/^asset-item/)).toBeNull();
  });

  it("calls onClick with the row data", async () => {
    const { user } = render(<AssetRow {...baseProps} metaCurrencyId="bitcoin" />);

    await user.press(screen.getByTestId("asset-item-meta-bitcoin"));

    expect(baseProps.onClick).toHaveBeenCalledWith({
      id: "bitcoin",
      name: "Bitcoin",
      ticker: "BTC",
      disabled: undefined,
    });
  });

  it("shows the explanation for a disabled row by meta-currency id", async () => {
    const onDisabledPress = jest.fn();
    const { user } = render(
      <AssetRow
        {...baseProps}
        metaCurrencyId="bitcoin"
        disabled
        disabledExplanation={explanation}
        onDisabledPress={onDisabledPress}
      />,
    );

    await user.press(screen.getByTestId("asset-item-explanation-meta-bitcoin"));

    expect(onDisabledPress).toHaveBeenCalledWith(explanation);
    expect(baseProps.onClick).not.toHaveBeenCalled();
  });

  it("gives the disabled explanation no testID without a meta-currency id", () => {
    render(
      <AssetRow
        {...baseProps}
        disabled
        disabledExplanation={explanation}
        onDisabledPress={jest.fn()}
      />,
    );

    expect(screen.queryByTestId(/^asset-item-explanation/)).toBeNull();
    expect(screen.getByRole("button", { name: explanation.title })).toBeTruthy();
  });
});
