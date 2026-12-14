import type { GetReceiveFamilyConfig } from "@features/flow-receive";

export const receiveAddressConfig: GetReceiveFamilyConfig = ({ accountExistence }) => {
  const isInactiveAccount = accountExistence?.used === false;
  return isInactiveAccount
    ? { readsAccountExistence: true, notices: ["tronInactiveAccount"] }
    : { readsAccountExistence: true };
};
