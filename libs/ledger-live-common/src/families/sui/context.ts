import type { SuiCoinConfig, SuiContext, SuiTransport } from "@ledgerhq/coin-sui/config";
import { getNetworkState } from "@ledgerhq/live-network";
import { buildContext } from "../../bridge/generic-coin-framework/api/context";

/**
 * Module-level transport selection. Set by the app at startup (via `useFeature` →
 * `setSuiTransport`); read by every `suiContext.config` call. Mirrors the
 * `ldmkCosmosSigner` pattern.
 */
let _suiTransport: SuiTransport = "grpc";

export const setSuiTransport = (transport: SuiTransport): void => {
  _suiTransport = transport;
};

const SUI_TRANSPORTS: readonly SuiTransport[] = ["grpc", "graphql"];

type SuiTransportFeature = { enabled?: boolean; params?: { transport?: string } } | null;

/**
 * Resolves the `suiTransport` feature flag to a transport, defaulting to `grpc`.
 *
 * Remote flag payloads reach the app unparsed — the registry's zod schemas supply defaults but do not
 * validate the fetched config — so neither field is trusted to hold its declared type. `enabled` must
 * be exactly `true`, because a truthiness test would let `"false"` switch a transport on, and an
 * unrecognised `params.transport` (including the retired `json`) falls back rather than being
 * returned as a `SuiTransport`.
 */
export const resolveSuiTransport = (suiTransportFeature?: SuiTransportFeature): SuiTransport => {
  if (suiTransportFeature?.enabled !== true) return "grpc";
  const transport = suiTransportFeature.params?.transport;
  return SUI_TRANSPORTS.find(candidate => candidate === transport) ?? "grpc";
};

const baseContext = buildContext<SuiCoinConfig>("sui");

/**
 * The coin-sui context: the currency's coin config, with what the host app owns set after the
 * merge — the transport from the central feature flag (not LiveConfig) and the client version the
 * app registered with the network layer. An empty app version leaves the header out, even when a
 * remote or local override carries one.
 */
export const suiContext: SuiContext = {
  ...baseContext,
  config: async currencyId => {
    const { ledgerClientVersion: _override, ...config } = await baseContext.config(currencyId);
    const clientVersion = getNetworkState().ledgerClientVersion;
    return {
      ...config,
      ...(clientVersion ? { ledgerClientVersion: clientVersion } : {}),
      features: { transport: _suiTransport },
    };
  },
};
