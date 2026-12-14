import type { SwapOperation, TokenAccount, Account } from "@ledgerhq/types-live";

export const mockTokenEvmLogic = jest.fn();
jest.mock("../getTokenFromAsset", () => {
  return {
    getTokenFromAsset: () => mockTokenEvmLogic(),
  };
});

const getSyncHash = jest.fn();
const createSwapHistoryMap = jest.fn();
jest.mock("../syncHelpers", () => {
  return {
    createSwapHistoryMap: () => createSwapHistoryMap(),
    mergeSubAccounts: (...args: [Account | undefined, Partial<TokenAccount>[]]) => {
      return args.at(1);
    },
    getSyncHash: () => getSyncHash(),
  };
});

getSyncHash.mockReturnValue("0x0000000000000000000000000000000000001d00");
createSwapHistoryMap.mockReturnValue(new Map<string, SwapOperation[]>([]));

const getNodeApi = jest.fn();
jest.mock("@ledgerhq/coin-evm/network", () => {
  return {
    getNodeApi: () => getNodeApi(),
  };
});

export const mockGetTokenBalance = jest.fn();
export const mockGetCoinBalance = jest.fn();
getNodeApi.mockReturnValue({
  getTokenBalance: () => mockGetTokenBalance(),
  getCoinBalance: () => mockGetCoinBalance(),
});
