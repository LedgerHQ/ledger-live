import network from "@ledgerhq/live-network";
import { flattenV5CurrenciesToAndFrom } from "../utils/flattenV5Currencies";
import { swapUserIPHeader } from "../utils/swapUserIPHeader";
import { DEFAULT_SWAP_TIMEOUT_MS } from "../utils/timeout";
import type { SwapCurrenciesResponse, SwapRequestContext } from "../utils/types";
import { fetchCurrencyToMock } from "./fetchCurrencyTo.mock";

type Props = {
  currencyFromId?: string;
  providers: string[];
  additionalCoinsFlag?: boolean;
};

export async function fetchCurrencyTo(
  context: SwapRequestContext,
  { currencyFromId, providers, additionalCoinsFlag = false }: Props,
): Promise<string[]> {
  if (context.useMocks) return flattenV5CurrenciesToAndFrom(fetchCurrencyToMock);

  const url = new URL(`${context.baseUrl}/currencies/to`);

  url.searchParams.append("providers-whitelist", providers.join(","));
  url.searchParams.append("additional-coins-flag", additionalCoinsFlag.toString());
  url.searchParams.append("currency-from", currencyFromId!);
  const headers = swapUserIPHeader(context.userIP);

  const { data } = await network<SwapCurrenciesResponse>({
    method: "GET",
    url: url.toString(),
    timeout: DEFAULT_SWAP_TIMEOUT_MS,
    ...(headers !== undefined ? { headers } : {}),
  });
  return flattenV5CurrenciesToAndFrom(data);
}
