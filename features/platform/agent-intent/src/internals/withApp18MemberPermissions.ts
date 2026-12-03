import type {
  GetOrCreateTrustchainCallbacks,
  TrustchainSDK,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { APP_18_MEMBER_PERMISSIONS } from "./constants";

type GetOrCreateTrustchain = TrustchainSDK["getOrCreateTrustchain"];

// Remove once the wallet pins the LKRP that declares the option (ts-libs#205): the pinned one
// neither declares it nor honours it.
type CallbacksWithPermissions = GetOrCreateTrustchainCallbacks & {
  softwareMemberPermissions: number;
};

/**
 * Wraps an SDK so that `getOrCreateTrustchain` always adds this app's member with
 * `APP_18_MEMBER_PERMISSIONS`, whatever the caller passes. Every other method runs on the wrapped
 * SDK itself, so the two share their state (the cached logins).
 */
export function withApp18MemberPermissions<
  Sdk extends Pick<TrustchainSDK, "getOrCreateTrustchain">,
>(sdk: Sdk): Sdk {
  const getOrCreateTrustchain: GetOrCreateTrustchain = (
    deviceId,
    memberCredentials,
    callbacks,
    topic,
    currentTrustchain,
  ) => {
    const pinned: CallbacksWithPermissions = {
      ...callbacks,
      softwareMemberPermissions: APP_18_MEMBER_PERMISSIONS,
    };
    return sdk.getOrCreateTrustchain(deviceId, memberCredentials, pinned, topic, currentTrustchain);
  };

  const bound = new Map<PropertyKey, { method: unknown; boundMethod: unknown }>();
  return new Proxy(sdk, {
    get(target, property) {
      if (property === "getOrCreateTrustchain") return getOrCreateTrustchain;
      const value: unknown = Reflect.get(target, property, target);
      if (typeof value !== "function") return value;
      const cached = bound.get(property);
      if (cached?.method === value) return cached.boundMethod;
      const boundMethod: unknown = value.bind(target);
      bound.set(property, { method: value, boundMethod });
      return boundMethod;
    },
  });
}
