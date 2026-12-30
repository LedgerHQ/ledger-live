import { create } from "axios";
import BigNumber from "bignumber.js";
import type {
  SwapPayloadRequestData,
  SwapPayloadResponse,
  SwapRequestContext,
} from "../utils/types";

export async function retrieveSwapPayload(
  context: Pick<SwapRequestContext, "baseUrl">,
  data: SwapPayloadRequestData,
): Promise<SwapPayloadResponse> {
  const swapAxiosClient = create({
    baseURL: context.baseUrl,
  });

  const request = {
    provider: data.provider,
    deviceTransactionId: data.deviceTransactionId,
    from: data.fromAccountCurrency,
    to: data.toNewTokenId || data.toAccountCurrency,
    address: data.toAccountAddress,
    refundAddress: data.fromAccountAddress,
    amountFrom: data.amount,
    amountFromInSmallestDenomination: new BigNumber(data.amountInAtomicUnit.toString()).toFixed(),
    rateId: data.quoteId,
  };

  const headers: Record<string, string> = {};
  if (data.correlationId) headers["x-correlation-id"] = data.correlationId;
  if (data.flags?.wallet40Ux) headers["x-ledger-client-v4-ux"] = "true";
  const requestConfig = Object.keys(headers).length > 0 ? { headers } : undefined;
  const res = await swapAxiosClient.post("/swap", request, requestConfig);

  return {
    binaryPayload: res.data?.binaryPayload,
    signature: res.data?.signature,
    payinAddress: res.data?.payinAddress,
    swapId: res.data?.swapId,
    payinExtraId: res.data?.payinExtraId,
    extraTransactionParameters: res.data?.extraTransactionParameters,
  };
}
