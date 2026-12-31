import { track } from "@shared/analytics";
import { Track } from "@shared/analytics-react";
import React, { ReactNode, useCallback } from "react";
import { useSelector, useDispatch } from "~/context/hooks";
import { useTranslation } from "~/context/Locale";
import { Flex, Text, Switch } from "@ledgerhq/native-ui";
import SettingsRow from "~/components/SettingsRow";
import { setMevProtection } from "~/actions/settings";
import { mevProtectionSelector } from "~/reducers/settings";
import { Linking } from "react-native";
import styled from "styled-components/native";
import { useLocalizedUrl } from "LLM/hooks/useLocalizedUrls";
import { urls } from "~/utils/urls";

const StyledText = styled(Text).attrs(() => ({
  color: "neutral.c70",
}))`
  text-decoration: underline;
  text-decoration-color: ${({ theme }) => theme.colors.neutral.c70};
`;
const MevProtectionRow = () => {
  const { t } = useTranslation();
  const mevProctection = useSelector(mevProtectionSelector);
  const mevProtectionUrl = useLocalizedUrl(urls.mevProtection);
  const dispatch = useDispatch();

  const onPressLink = (url: string) => Linking.openURL(url);

  const toggleMevProtection = useCallback(
    (value: boolean) => {
      dispatch(setMevProtection(value));

      track(
        "toggle_clicked",
        {
          toggleAction: value ? "ON" : "OFF",
          toggle: "MEV",
          page: "Page Settings General",
        },
        { mandatory: true },
      );
    },
    [dispatch],
  );

  const description: ReactNode = (
    <Flex>
      <Text variant="body" fontWeight="medium" color="neutral.c70">
        {t("settings.display.mevProtectionDesc")}
      </Text>
      <StyledText onPress={() => onPressLink(mevProtectionUrl)} variant="body" fontWeight="medium">
        {t("settings.display.mevProtectionLearnMore")}
      </StyledText>
    </Flex>
  );

  const title = t("settings.display.mevProtection");

  return (
    <>
      <Track event={mevProctection ? "mev_activated" : "mev_disactivated"} onUpdate />
      <SettingsRow event="MevProtectionRow" title={title} noTextDesc desc={description}>
        <Switch
          accessibilityLabel={title}
          checked={mevProctection}
          onChange={() => toggleMevProtection(!mevProctection)}
        />
      </SettingsRow>
    </>
  );
};

export default MevProtectionRow;
