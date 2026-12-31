import React, { memo } from "react";
import { Trans } from "~/context/Locale";
import { IconsLegacy, IconBox, Text, Flex, Log } from "@ledgerhq/native-ui";

import { IconOrElementType } from "@ledgerhq/native-ui/components/Icon/type";
import Alert from "./Alert";
import Button from "./Button";
import SafeAreaViewFixed from "./SafeAreaView";

type Props = {
  onClose?: () => void;
  onViewDetails?: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  primaryButton?: React.ReactNode;
  secondaryButton?: React.ReactNode;
  icon?: IconOrElementType;
  iconColor?: string;
  iconBoxSize?: number;
  iconSize?: number;
  info?: React.ReactNode;
  onLearnMore?: () => void;
  /** Added to the events of the default buttons. */
  eventProperties?: Record<string, unknown>;
};

function ValidateSuccess({
  onClose,
  onViewDetails,
  title,
  description,
  primaryButton,
  secondaryButton,
  icon = IconsLegacy.CheckAloneMedium,
  iconColor = "success.c50",
  iconBoxSize = 64,
  iconSize = 24,
  info,
  onLearnMore,
  eventProperties,
}: Props) {
  return (
    <SafeAreaViewFixed isFlex edges={["bottom"]} testID="validate-success-screen">
      <Flex flex={1} flexDirection="column" justifyContent="center" alignItems="center">
        {icon ? (
          <IconBox Icon={icon} color={iconColor} boxSize={iconBoxSize} iconSize={iconSize} />
        ) : null}
        <Flex py={8}>
          <Log>{title || <Trans i18nKey="send.validation.sent" />}</Log>
        </Flex>
        <Text
          variant="body"
          fontWeight="medium"
          color="neutral.c70"
          mt={6}
          mb={7}
          textAlign="center"
        >
          {description || <Trans i18nKey="send.validation.confirm" />}
        </Text>
        {info && (
          <Alert type="primary" onLearnMore={onLearnMore}>
            {info}
          </Alert>
        )}
      </Flex>
      <Flex marginX={6}>
        {primaryButton ||
          (onViewDetails && (
            <Button
              event="SendSuccessViewDetails"
              eventProperties={eventProperties}
              type="main"
              outline={false}
              onPress={onViewDetails}
              mt={6}
              testID="success-view-details-button"
            >
              <Trans i18nKey="send.validation.button.details" />
            </Button>
          ))}
        {secondaryButton ||
          (onClose && (
            <Button
              testID="success-close-button"
              event="SendSuccessClose"
              eventProperties={eventProperties}
              type={undefined}
              outline={false}
              onPress={onClose}
              mt={6}
            >
              <Trans i18nKey="common.close" />
            </Button>
          ))}
      </Flex>
    </SafeAreaViewFixed>
  );
}

export default memo<Props>(ValidateSuccess);
