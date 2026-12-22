import { useCallback, type JSX } from "react";
import {
  Pressable as BasePressable,
  Switch as NativeSwitch,
  SwitchProps as NativeSwitchProps,
} from "react-native";
import { useTheme } from "styled-components/native";
import Text from "../../Text";
import proxyStyled, { BaseStyledProps } from "../../../components/styled";

export type SwitchProps = {
  checked: boolean;
  onChange?: (value: boolean) => void;
  disabled?: boolean;
  label?: string;
  testID?: string;
} & Omit<Partial<NativeSwitchProps>, "onChange">;

const Pressable = proxyStyled(BasePressable).attrs<BaseStyledProps>({
  flexDirection: "row",
  alignItems: "center",
})``;

const Switch = ({
  checked,
  onChange,
  disabled,
  label,
  testID,
  accessibilityLabel,
}: SwitchProps): JSX.Element => {
  const { colors, space } = useTheme();

  const handlePress = useCallback(() => {
    if (disabled) return;
    onChange && onChange(!checked);
  }, [checked, disabled, onChange]);

  return (
    <Pressable onPress={handlePress} accessible={false}>
      <NativeSwitch
        trackColor={{
          false: colors.neutral.c50,
          true: colors.primary.c70,
        }}
        thumbColor={colors.constant.white}
        onValueChange={onChange}
        value={checked}
        disabled={disabled}
        ios_backgroundColor={colors.neutral.c50}
        testID={testID}
        accessibilityLabel={accessibilityLabel ?? label}
      />
      {label ? (
        <Text
          accessible={false}
          importantForAccessibility="no"
          variant="body"
          color={checked ? colors.primary.c90 : colors.neutral.c100}
          style={{ marginLeft: space[3], flexShrink: 1 }}
        >
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
};

export default Switch;
