import network from "@ledgerhq/live-network";
import { flattenV5CurrenciesToAndFrom } from "../utils/flattenV5Currencies";
import { swapUserIPHeader } from "../utils/swapUserIPHeader";
import { DEFAULT_SWAP_TIMEOUT_MS } from "../utils/timeout";
import type { SwapCurrenciesResponse, SwapRequestContext } from "../utils/types";
import { fetchCurrencyFromMock } from "./fetchCurrencyFrom.mock";

type Props = {
  currencyTo?: string;
  providers: string[];
  additionalCoinsFlag?: boolean;
};

export async function fetchCurrencyFrom(
  context: SwapRequestContext,
  { currencyTo, providers, additionalCoinsFlag = false }: Props,
): Promise<string[]> {
  if (context.useMocks) return flattenV5CurrenciesToAndFrom(fetchCurrencyFromMock);

  const headers = swapUserIPHeader(context.userIP);
  const url = new URL(`${context.baseUrl}/currencies/from`);
  url.searchParams.append("providers-whitelist", providers.join(","));
  url.searchParams.append("additional-coins-flag", additionalCoinsFlag.toString());

  if (currencyTo) {
    url.searchParams.append("currency-to", currencyTo);
  }

  try {
    const { data } = await network<SwapCurrenciesResponse>({
      method: "GET",
      url: url.toString(),
      timeout: DEFAULT_SWAP_TIMEOUT_MS,
      ...(headers !== undefined ? { headers } : {}),
    });
    return flattenV5CurrenciesToAndFrom(data);
  } catch (error) {
    throw new Error("Something went wrong in fetchCurrencyFrom call", { cause: error });
  }
}
