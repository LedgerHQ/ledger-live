import ethereumProvider from "@ledgerhq/ethereum-provider/lib/ethereum-provider.umd.json";
import type { DappProviders } from "@ledgerhq/live-common/platform/types";

export const EVM_INJECTED_JAVASCRIPT = `
${ethereumProvider.code}

window.addEventListener("load", LedgerLiveEthereumProvider.onPageLoad);

true; // note: this is required, or you'll sometimes get silent failures
`;

const DAPP_INJECTED_JAVASCRIPT_BY_PROVIDER: Partial<Record<DappProviders, string>> = {
  evm: EVM_INJECTED_JAVASCRIPT,
};

export function getDappInjectedJavaScript(provider: DappProviders | undefined): string | undefined {
  return provider ? DAPP_INJECTED_JAVASCRIPT_BY_PROVIDER[provider] : undefined;
}
