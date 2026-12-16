import type { GetMultipleStatus, PostSwapAccepted, PostSwapCancelled } from "./types";

const simulateNetworkDelay = () => new Promise(resolve => setTimeout(resolve, 800));

export const mockGetStatus: GetMultipleStatus = async statusList => {
  await simulateNetworkDelay();
  return statusList.map(s => ({
    ...s,
    status: "finished",
    finalAmount: undefined,
  }));
};

export const mockPostSwapAccepted: PostSwapAccepted = async () => {
  await simulateNetworkDelay();
  return null;
};

export const mockPostSwapCancelled: PostSwapCancelled = async () => {
  await simulateNetworkDelay();
  return null;
};
