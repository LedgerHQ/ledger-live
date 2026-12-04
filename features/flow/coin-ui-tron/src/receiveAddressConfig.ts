import type { CoinUIReceive } from "@features/platform-coin-ui";

export const receiveAddressConfig: NonNullable<CoinUIReceive["addressConfig"]> = ({
  accountStatus,
}) => (accountStatus?.used === false ? { notices: ["tronInactiveAccount"] } : {});
