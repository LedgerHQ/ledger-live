import React from "react";
import { Coins } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { CoinUIAction } from "@features/platform-coin-ui";
import { toLumenIconSize } from "./lumenIconSize";

export const StakeIcon: NonNullable<CoinUIAction["icon"]> = ({ size }) => (
  <Coins size={toLumenIconSize(size)} />
);
