import type { GetReceiveFamilyConfig, ReceiveNoticeId } from "@features/flow-receive";

const receiveAddressConfig: GetReceiveFamilyConfig = ({ asset, derivationTag }) => {
  const notices: ReceiveNoticeId[] = ["utxo"];
  if (derivationTag === "taproot") notices.push("taproot");
  if (asset.id === "dash") notices.push("dashStaking");
  return { notices };
};

export default receiveAddressConfig;
