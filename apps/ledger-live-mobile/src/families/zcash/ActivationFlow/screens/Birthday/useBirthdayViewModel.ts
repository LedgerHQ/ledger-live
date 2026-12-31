import { useCallback } from "react";
import { ZCASH_ACTIVATION_DATE_STRING } from "@ledgerhq/coin-zcash/constants";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { accountsSelector } from "~/reducers/accounts";
import { ScreenName } from "~/const";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { isCostlyBirthday, isInvalidBirthday, localToday } from "../../activation";
import { useActivationFlow } from "../../ActivationFlowContext";
import { useBirthdayBlockHeight } from "../../hooks/useBirthdayBlockHeight";
import type { ZcashActivationFlowParamList } from "../../types";

export const BIRTHDAY_LEARN_MORE_URL = "https://support.ledger.com/article/115005177269-zd";

export type BirthdayProps = StackNavigatorProps<
  ZcashActivationFlowParamList,
  ScreenName.ZcashActivationBirthday
>;

export function useBirthdayViewModel({ navigation, route }: BirthdayProps) {
  const { t } = useTranslation();
  const { accountId } = route.params;
  const account = useSelector(accountsSelector).find(a => a.id === accountId);
  const { birthday, syncFromZero, setBirthday, setSyncFromZero } = useActivationFlow();

  const today = localToday();
  const invalid = isInvalidBirthday(birthday, today);
  const blockHeight = useBirthdayBlockHeight(account, birthday, !invalid && !syncFromZero);

  const onToggleSyncFromZero = useCallback(() => {
    setBirthday(syncFromZero ? localToday() : ZCASH_ACTIVATION_DATE_STRING);
    setSyncFromZero(!syncFromZero);
  }, [syncFromZero, setBirthday, setSyncFromZero]);

  const onContinue = useCallback(() => {
    navigation.navigate(ScreenName.ZcashActivationUfvk, { accountId });
  }, [navigation, accountId]);

  return {
    t,
    birthday,
    syncFromZero,
    invalid,
    blockHeight,
    showCostNotice: isCostlyBirthday(birthday, today, syncFromZero),
    learnMoreUrl: BIRTHDAY_LEARN_MORE_URL,
    onChangeBirthday: setBirthday,
    onToggleSyncFromZero,
    onContinue,
    trackScreen: {
      category: "Export ZCash key",
      name: "Step birthday",
      flow: "exportUfvk",
      currency: "zcash",
    },
  };
}

export type BirthdayViewModel = ReturnType<typeof useBirthdayViewModel>;
