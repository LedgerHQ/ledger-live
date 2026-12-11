import network from "@ledgerhq/live-network";
import { flattenV5CurrenciesAll } from "../utils/flattenV5Currencies";
import { swapUserIPHeader } from "../utils/swapUserIPHeader";
import { DEFAULT_SWAP_TIMEOUT_MS } from "../utils/timeout";
import type { SwapCurrenciesAllResponse, SwapRequestContext } from "../utils/types";
import { fetchCurrencyAllMock } from "./fetchCurrencyAll.mock";

type Props = {
  additionalCoinsFlag?: boolean;
  providers: string[];
};

export async function fetchCurrencyAll(
  context: SwapRequestContext,
  { providers, additionalCoinsFlag = false }: Props,
): Promise<string[]> {
  if (context.useMocks) return flattenV5CurrenciesAll(fetchCurrencyAllMock);

  const url = new URL(`${context.baseUrl}/currencies/all`);
  url.searchParams.append("providers-whitelist", providers.join(","));
  url.searchParams.append("additional-coins-flag", additionalCoinsFlag.toString());
  const headers = swapUserIPHeader(context.userIP);

  const { data } = await network<SwapCurrenciesAllResponse>({
    method: "GET",
    url: url.toString(),
    timeout: DEFAULT_SWAP_TIMEOUT_MS,
    ...(headers !== undefined ? { headers } : {}),
  });
  return flattenV5CurrenciesAll(data);
}
