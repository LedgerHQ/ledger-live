import { CryptoOrTokenCurrencyIdSchema, type CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { ReceiveFamilyConfigInput } from "./types";

type MockReceiveFamilyConfigInputOverrides = Partial<Omit<ReceiveFamilyConfigInput, "asset">> & {
  asset?: Readonly<{ id: string; type?: CryptoOrTokenCurrency["type"] }>;
};

export function mockReceiveFamilyConfigInput({
  asset,
  ...overrides
}: MockReceiveFamilyConfigInputOverrides = {}): ReceiveFamilyConfigInput {
  return {
    featureFlags: {},
    ...overrides,
    asset: {
      id: CryptoOrTokenCurrencyIdSchema.parse(asset?.id ?? "bitcoin"),
      type: asset?.type ?? "CryptoCurrency",
    },
  };
}
