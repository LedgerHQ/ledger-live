import { track } from "@shared/analytics";
import React, { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "~/context/Locale";
import { Button } from "@ledgerhq/lumen-ui-rnative";
import { BottomGradientFooter } from "LLM/components/BottomGradientFooter";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { navigateToSwapTab } from "~/screens/Swap/navigation/navigateToSwapTab";
import { ANALYTICS_PAGE } from "../../../const";

const FooterButton: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<BaseNavigatorStackParamList>>();

  const redirectToSwap = useCallback(() => {
    navigateToSwapTab({ navigation });
  }, [navigation]);

  const onPress = useCallback(() => {
    track("button_clicked", {
      button: "Swap",
      page: ANALYTICS_PAGE,
    });
    redirectToSwap();
  }, [redirectToSwap]);

  return (
    <BottomGradientFooter testID="analytics-swap-footer">
      <Button appearance="base" size="md" isFull onPress={onPress}>
        {t("analyticsAllocation.actions.swap")}
      </Button>
    </BottomGradientFooter>
  );
};

export default React.memo(FooterButton);
