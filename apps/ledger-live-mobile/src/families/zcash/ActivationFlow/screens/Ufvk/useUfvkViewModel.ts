import { useCallback } from "react";
import { useTranslation } from "~/context/Locale";
import { ScreenName } from "~/const";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import type { ZcashActivationFlowParamList } from "../../types";

export type UfvkProps = StackNavigatorProps<
  ZcashActivationFlowParamList,
  ScreenName.ZcashActivationUfvk
>;

export function useUfvkViewModel({ navigation, route }: UfvkProps) {
  const { t } = useTranslation();
  const { accountId } = route.params;

  const onContinue = useCallback(() => {
    navigation.navigate(ScreenName.ZcashActivationDevice, { accountId });
  }, [navigation, accountId]);

  return {
    t,
    onContinue,
    trackScreen: {
      category: "Export ZCash key",
      name: "Step UFVK",
      flow: "exportUfvk",
      currency: "zcash",
    },
  };
}

export type UfvkViewModel = ReturnType<typeof useUfvkViewModel>;
