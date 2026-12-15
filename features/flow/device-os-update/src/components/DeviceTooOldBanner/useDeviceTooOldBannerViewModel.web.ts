import { useOsUpdatePorts } from "../../hooks/OsUpdatePortsProvider";

export function useDeviceTooOldBannerViewModel() {
  const { openSupport } = useOsUpdatePorts();

  return { onContactSupport: openSupport };
}
