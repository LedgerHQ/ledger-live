import { swapProviderDisplayName, swapProviderIconUrl } from "@features/platform-agent-intent/swap";

export type SwapProviderDisplay = Readonly<{ label: string; iconUrl?: string }>;

export function swapProviderDisplay(provider: string): SwapProviderDisplay {
  const label = swapProviderDisplayName(provider);
  const iconUrl = swapProviderIconUrl(provider);
  return iconUrl ? { label, iconUrl } : { label };
}
