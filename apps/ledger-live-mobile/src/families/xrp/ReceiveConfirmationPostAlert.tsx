import React from "react";
import { useNavigation } from "@react-navigation/native";
import type { ParamListBase } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { Account } from "@ledgerhq/types-live";
import { Banner, Box, Button } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "~/context/Locale";
import { hasTokenStandardEnabled, navigateToAddToken } from "./utils";

type Props = Readonly<{
  mainAccount: Account;
}>;

export default function ReceiveConfirmationPostAlert({ mainAccount }: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();

  if (!hasTokenStandardEnabled(mainAccount.currency.id)) return null;

  return (
    <Box lx={{ width: "full", paddingHorizontal: "s16" }}>
      <Banner
        appearance="info"
        description={t("xrp.addToken.addTokenFirst")}
        testID="xrp-receive-add-token-alert"
        primaryAction={
          <Button
            appearance="transparent"
            size="sm"
            onPress={() => navigateToAddToken(navigation, mainAccount.id)}
            testID="xrp-receive-add-token"
          >
            {t("xrp.addToken.cta")}
          </Button>
        }
      />
    </Box>
  );
}
