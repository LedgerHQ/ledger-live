import type { SwapProviderDisplay } from "../providers";

export type ProviderMarkProps = Readonly<{ provider: SwapProviderDisplay }>;

export type ProviderMarkViewProps = Readonly<{
  label: string;
  iconUrl: string | undefined;
  onIconError: () => void;
}>;
