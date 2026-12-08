import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";

export const USD = getFiatCurrencyByTicker("USD");

const SMALLEST_SHOWN_USD = 0.01;

const usdFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatUsd(value: number): string {
  const belowSmallestShown = value > 0 && value < SMALLEST_SHOWN_USD;
  return belowSmallestShown ? `< ${usdFormat.format(SMALLEST_SHOWN_USD)}` : usdFormat.format(value);
}
