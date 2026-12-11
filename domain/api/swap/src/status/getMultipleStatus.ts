import network from "@ledgerhq/live-network";
import { mockGetStatus } from "../utils/mock";
import { swapUserIPHeader } from "../utils/swapUserIPHeader";
import type { SwapRequestContext, SwapStatus, SwapStatusRequest } from "../utils/types";

export const getMultipleStatus = async (
  context: SwapRequestContext,
  statusList: SwapStatusRequest[],
): Promise<SwapStatus[]> => {
  if (context.useMocks) return mockGetStatus(statusList);

  const headers = swapUserIPHeader(context.userIP);
  const { data } = await network<SwapStatus[], SwapStatusRequest[]>({
    method: "POST",
    url: `${context.baseUrl}/swap/status`,
    data: statusList,
    ...(headers !== undefined ? { headers } : {}),
  });
  return data;
};
