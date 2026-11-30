import type { GetReceiveFamilyConfig } from "@features/flow-receive";

const receiveAddressConfig: GetReceiveFamilyConfig = () => ({ activationMethod: "association" });

export default receiveAddressConfig;
