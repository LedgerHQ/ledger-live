import type { TokenCurrency } from "@domain/entity-currency-token";

export const esdtToken = {
  id: "elrond/esdt/555344432d633736663166",
  tokenType: "esdt",
  contractAddress: "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
  tokenIdentifier: "USDC-c76f1f",
  name: "WrappedUSDC",
  ticker: "USDC",
  units: [{ name: "WrappedUSDC", code: "USDC", magnitude: 6 }],
  ledgerSignature: "aabbcc",
} as unknown as TokenCurrency;
