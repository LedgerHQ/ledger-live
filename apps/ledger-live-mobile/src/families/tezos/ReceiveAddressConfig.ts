import type { GetReceiveFamilyConfig } from "@features/flow-receive";

const receiveAddressConfig: GetReceiveFamilyConfig = ({ receiveNotices }) => ({
  readsReceiveNotices: true,
  ...(receiveNotices?.delegatedFunds && { notices: ["tezosDelegation"] }),
});

export default receiveAddressConfig;
