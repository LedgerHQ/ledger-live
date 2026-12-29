import React from "react";
import styled from "styled-components/native";
import Text from "../../../Text";
import { IconOrElementType } from "../../../Icon/type";
import { BoxedIcon } from "../../../Icon";
import { Flex } from "../../index";
import { space } from "styled-system";
import { Close } from "@ledgerhq/icons-ui/native";
import { useTheme } from "styled-components/native";

type ModalHeaderProps = {
  Icon?: IconOrElementType;
  iconColor?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  subtitle?: string;
};

const CloseContainer = styled.View`
  display: flex;
  align-items: flex-end;
  margin-bottom: ${p => p.theme.space[6]}px;
  z-index: 10;
`;

const ClosePressableExtendedBounds = styled.TouchableOpacity.attrs<{ p: number }>({
  p: 3,
})<{ p?: number }>`
  ${space};
  border-radius: 100px;
  background-color: ${p => p.theme.colors.neutral.c30};
`;

const StyledTitle = styled(Text).attrs({ variant: "h2" })`
  text-transform: uppercase;
`;

const StyledSubtitle = styled(Text).attrs({
  variant: "subtitle",
  color: "neutral.c80",
})`
  text-transform: uppercase;
  text-align: center;
  margin-bottom: ${p => p.theme.space[2]}px;
`;

export function ModalHeader({
  Icon,
  iconColor,
  title,
  description,
  subtitle,
}: ModalHeaderProps): React.ReactElement | null {
  if (!(Icon || subtitle || title || description)) return null;
  return (
    <Flex alignItems={"center"} mb={7}>
      {Icon && (
        <Flex mb={7}>
          {React.isValidElement(Icon) ? (
            Icon
          ) : (
            <BoxedIcon size={64} Icon={Icon} iconSize={24} iconColor={iconColor} />
          )}
        </Flex>
      )}
      {subtitle && <StyledSubtitle textAlign={"center"}>{subtitle}</StyledSubtitle>}
      {title && <StyledTitle textAlign={"center"}>{title}</StyledTitle>}
      {description && (
        <Text variant={"body"} color={"neutral.c70"} textAlign={"center"} mt={6}>
          {description}
        </Text>
      )}
    </Flex>
  );
}

export function ModalHeaderCloseButton({ onClose }: { onClose?: () => void }): React.ReactElement {
  const { colors } = useTheme();

  return (
    <CloseContainer>
      <ClosePressableExtendedBounds onPress={onClose} testID="modal-close-button">
        <Close color={colors.neutral.c100} size="XS" />
      </ClosePressableExtendedBounds>
    </CloseContainer>
  );
}
