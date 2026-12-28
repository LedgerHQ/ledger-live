import type { GetReceiveFamilyConfig } from "@features/flow-receive";

export const receiveAddressConfig: GetReceiveFamilyConfig = ({ receiveNotices }) => ({
  readsReceiveNotices: true,
  ...(receiveNotices?.delegatedFunds && { notices: ["tezosDelegation"] }),
});
