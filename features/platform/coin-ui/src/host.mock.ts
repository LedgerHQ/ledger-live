import type { CoinUIHost } from "./contract";

export function mockCoinUIHost(overrides: Partial<CoinUIHost> = {}): CoinUIHost {
  return {
    useFormatAmount: () => (_assetId, amount) => amount,
    useDiscreetMode: () => false,
    useEarnLabel: () => "Earn",
    useAddressExplorerUrl: () => () => undefined,
    useCanEarn: () => false,
    useNavigate: () => () => undefined,
    ...overrides,
  };
}
