import { useCallback, useEffect, useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import type { BaseOnboardingNavigatorParamList } from "~/components/RootNavigator/types/BaseOnboardingNavigator";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import type { ScreenName } from "~/const";
import { useLockAncestorSwipes } from "../../hooks/useLockAncestorSwipes";
import { toOsUpdateDevice } from "../../ports/osUpdateDevice";
import { useOsUpdatePortsAdapter } from "../../ports/useOsUpdatePortsAdapter";

type Props = StackNavigatorProps<BaseOnboardingNavigatorParamList, ScreenName.OsUpdate>;

export function useOnboardingBootloaderRepairViewModel({ route }: Props) {
  const navigation = useNavigation();
  const ports = useOsUpdatePortsAdapter();
  const { device: routeDevice, mode } = route.params;
  const device = useMemo(() => toOsUpdateDevice(routeDevice), [routeDevice]);

  const leave = useCallback(() => navigation.goBack(), [navigation]);
  useLockAncestorSwipes();

  useEffect(() => {
    if (!ports) leave();
  }, [ports, leave]);

  return { ports, device, mode, leave };
}
