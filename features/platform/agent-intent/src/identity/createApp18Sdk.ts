import type { TrustchainSDK, TrustchainSDKContext } from "@ledgerhq/ledger-key-ring-protocol/types";
import { APP_18_APPLICATION_ID } from "../internals/constants";
import { withApp18MemberPermissions } from "../internals/withApp18MemberPermissions";

/**
 * Builds the SDK of the App-18 device step: application 18, and `getOrCreateTrustchain` always
 * adds this member with KEY_READER | KEY_CREATOR. `name` is the instance name Ledger Sync shows.
 */
export function createApp18Sdk<Sdk extends Pick<TrustchainSDK, "getOrCreateTrustchain">>(params: {
  readonly name: string;
  readonly apiBaseUrl: string;
  readonly createSdk: (context: TrustchainSDKContext) => Sdk;
}): Sdk {
  return withApp18MemberPermissions(
    params.createSdk({
      applicationId: APP_18_APPLICATION_ID,
      name: params.name,
      apiBaseUrl: params.apiBaseUrl,
    }),
  );
}
