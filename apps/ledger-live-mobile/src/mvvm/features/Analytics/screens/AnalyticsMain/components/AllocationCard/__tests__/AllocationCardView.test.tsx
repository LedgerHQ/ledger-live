import React from "react";
import { fireEvent, render, screen } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { AllocationCardView } from "../AllocationCardView";

jest.mock("@ledgerhq/lumen-ui-rnative/visualization", () =>
  jest
    .requireActual("LLM/features/Analytics/__integrations__/mockLumenVisualization")
    .createLumenVisualizationMock(),
);

const segments = [
  { id: "bitcoin", label: getCryptoCurrencyById("bitcoin").ticker, value: 0.6 },
  { id: "ethereum", label: getCryptoCurrencyById("ethereum").ticker, value: 0.4 },
];

const touchEvent = () => ({
  persist: jest.fn(),
  nativeEvent: { touches: [], changedTouches: [], identifier: 1, timestamp: 0 },
});

const renderView = (onPress = jest.fn()) => {
  render(<AllocationCardView segments={segments} assetsCount={2} onPress={onPress} />);
  return { card: screen.getByTestId("analytics-allocations"), onPress };
};

describe("AllocationCardView", () => {
  it("shows the number of assets in the donut", () => {
    renderView();

    expect(screen.getByText("2")).toBeVisible();
  });

  it("lists the tickers of the assets", () => {
    renderView();

    expect(screen.getByText("BTC")).toBeVisible();
    expect(screen.getByText("ETH")).toBeVisible();
  });

  it("opens the allocation when the card is pressed", () => {
    const { card, onPress } = renderView();

    fireEvent.press(card);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("opens the allocation when a ticker is pressed", () => {
    const { onPress } = renderView();

    fireEvent.press(screen.getByText("BTC"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("is fully opaque at rest", () => {
    const { card } = renderView();

    expect(card).toHaveStyle({ opacity: 1 });
  });

  it("fades while it is pressed", () => {
    const { card } = renderView();

    fireEvent(card, "responderGrant", touchEvent());

    expect(card).toHaveStyle({ opacity: 0.7 });
  });
});
