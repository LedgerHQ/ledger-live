import React, { useContext } from "react";
import { withDeviceOnLedgerSyncApp } from "./withDeviceOnLedgerSyncApp";
import { TrustchainSDK } from "@ledgerhq/ledger-key-ring-protocol/types";
import { getSdk } from "@ledgerhq/ledger-key-ring-protocol/index";
import { getEnv } from "@shared/env";

export const defaultContext = {
  applicationId: 16,
  name: "WebTools",
  apiBaseUrl: getEnv("TRUSTCHAIN_API_STAGING"),
};

export const TrustchainSDKContext = React.createContext<TrustchainSDK>(
  getSdk(false, defaultContext, withDeviceOnLedgerSyncApp),
);

export const useTrustchainSDK = () => useContext(TrustchainSDKContext);
