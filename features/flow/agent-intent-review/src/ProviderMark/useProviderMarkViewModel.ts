import { useState } from "react";
import type { ProviderMarkProps, ProviderMarkViewProps } from "./ProviderMark.types";

export function useProviderMarkViewModel({
  provider: { label, iconUrl },
}: ProviderMarkProps): ProviderMarkViewProps {
  const [failedIconUrl, setFailedIconUrl] = useState<string>();
  return {
    label,
    iconUrl: iconUrl === failedIconUrl ? undefined : iconUrl,
    onIconError: () => setFailedIconUrl(iconUrl),
  };
}
