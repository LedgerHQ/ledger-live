import { TrackScreen } from "@shared/analytics-react";
import React from "react";
import { useTranslation } from "~/context/Locale";
import { Flex, Text } from "@ledgerhq/native-ui";
import styled, { useTheme } from "styled-components/native";
import { AnalyticsPage } from "../../hooks/useLedgerSyncAnalytics";

type Props = Readonly<{
  pinCode: string;
  sizesToContent?: boolean;
}>;

export default function PinCodeDisplay({ pinCode, sizesToContent = false }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Flex
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      height={sizesToContent ? undefined : "100%"}
      pb={sizesToContent ? 7 : undefined}
      testID="ws-pin-code-display"
    >
      <TrackScreen category={AnalyticsPage.PinCode} />
      <Text variant="h4" fontWeight="semiBold" color="neutral.c100" textAlign="center">
        {t("walletSync.synchronize.qrCode.pinCode.title")}
      </Text>

      <Text variant="bodyLineHeight" color="neutral.c70" textAlign="center" px={8} mt={6}>
        {t("walletSync.synchronize.qrCode.pinCode.desc")}
      </Text>

      <Flex flexDirection="row" justifyContent="center" mt={8} columnGap={12}>
        {pinCode?.split("").map((digit, index) => (
          <NumberContainer
            key={index}
            backgroundColor={colors.opacityDefault.c05}
            alignItems="center"
            justifyContent="center"
          >
            <Text variant="body" fontWeight="medium" color="neutral.c100">
              {digit}
            </Text>
          </NumberContainer>
        ))}
      </Flex>
    </Flex>
  );
}

const NumberContainer = styled(Flex)`
  border-radius: 8px;
  height: 50px;
  width: 50px;
`;
