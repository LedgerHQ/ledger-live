import type {
  GetOrCreateTrustchainCallbacks,
  TrustchainSDK,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { APP_18_MEMBER_PERMISSIONS } from "./constants";

type GetOrCreateTrustchain = TrustchainSDK["getOrCreateTrustchain"];

// Remove once the wallet pins the LKRP of ts-libs#205: the pinned one ignores this option.
type CallbacksWithPermissions = GetOrCreateTrustchainCallbacks & {
  softwareMemberPermissions: number;
};

// Other methods run bound to the wrapped SDK, so both share its cached logins.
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
