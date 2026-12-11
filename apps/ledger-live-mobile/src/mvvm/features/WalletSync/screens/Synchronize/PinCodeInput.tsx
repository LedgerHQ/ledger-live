import { TrackScreen } from "@shared/analytics-react";
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useTranslation } from "~/context/Locale";
import { Flex, Text } from "@ledgerhq/native-ui";
import styled from "styled-components/native";
import { AnalyticsPage } from "../../hooks/useLedgerSyncAnalytics";
import { NativeSyntheticEvent, TextInput, TextInputKeyPressEventData } from "react-native";
import { useBottomSheetKeyboardAwareInput } from "@shared/ui-queued-bottom-sheet/keyboard";

type Props = Readonly<{
  handleSendDigits: (input: string) => void;
  nbDigits: number;
  focusOnMount?: boolean;
  sizesToContent?: boolean;
}>;

export default function PinCodeInput({
  nbDigits,
  handleSendDigits,
  focusOnMount = false,
  sizesToContent = false,
}: Props) {
  const { t } = useTranslation();

  // Dynamically create refs based on the number of digits
  const inputRefs = useRef<(TextInput | null)[]>(Array(nbDigits).fill(null));
  const [digits, setDigits] = useState<string[]>(Array(nbDigits).fill(""));

  useEffect(() => {
    if (digits.every(digit => digit)) {
      handleSendDigits(digits.join(""));
    }
  }, [digits, handleSendDigits]);

  useEffect(() => {
    if (focusOnMount) {
      inputRefs.current[0]?.focus();
    }
  }, [focusOnMount]);

  const handleChange = (value: string, index: number) => {
    const newDigits = [...digits];
    newDigits[index] = value;
    setDigits(newDigits);
    if (value && index < nbDigits - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
    if (e.nativeEvent.key === "Backspace") {
      if (!digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      } else {
        const newDigits = [...digits];
        newDigits[index] = "";
        setDigits(newDigits);
      }
    }
  };

  return (
    <Flex
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      height={sizesToContent ? undefined : "100%"}
      pb={sizesToContent ? 7 : undefined}
      testID="ws-pin-code-input"
    >
      <TrackScreen category={AnalyticsPage.PinCode} />
      <Text variant="h4" fontWeight="semiBold" color="neutral.c100" textAlign="center">
        {t("walletSync.synchronize.qrCode.pinCode.title")}
      </Text>
      <Text variant="bodyLineHeight" color="neutral.c70" textAlign="center" px={8} mt={6}>
        {t("walletSync.synchronize.qrCode.pinCode.desc")}
      </Text>
      <Flex flexDirection="row" justifyContent="center" mt={8} columnGap={12}>
        {digits.map((digit, index) => (
          <DigitInput
            key={index}
            value={digit}
            onChange={value => handleChange(value, index)}
            onKeyPress={e => handleKeyPress(e, index)}
            index={index}
            ref={el => {
              inputRefs.current[index] = el;
            }}
          />
        ))}
      </Flex>
    </Flex>
  );
}

interface DigitInputProps {
  value: string;
  onChange: (value: string) => void;
  onKeyPress: (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => void;
  index: number;
}

const DigitInput = forwardRef<TextInput, DigitInputProps>(
  ({ value, onChange, onKeyPress, index }, forwardedRef) => {
    const [isFocused, setIsFocused] = useState(false);
    const inputRef = useRef<TextInput>(null);

    useImperativeHandle(forwardedRef, () => inputRef.current!);
    // Lifts the Lumen sheet over the keyboard; does nothing in a legacy drawer.
    const sheetKeyboard = useBottomSheetKeyboardAwareInput(inputRef);

    const handleChange = (text: string) => {
      if (text.length <= 1 && /^\d*$/.test(text)) {
        onChange(text);
      }
    };

    return (
      <NumberContainer
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        keyboardType="numeric"
        maxLength={1}
        autoFocus={index === 0}
        onFocus={event => {
          setIsFocused(true);
          sheetKeyboard.onFocus(event);
        }}
        onBlur={event => {
          setIsFocused(false);
          sheetKeyboard.onBlur(event);
        }}
        isFocused={isFocused}
        onKeyPress={e => onKeyPress(e, index)}
        textAlign="center"
      />
    );
  },
);

const NumberContainer = styled(TextInput)<{ isFocused: boolean }>`
  border-radius: 8px;
  height: 50px;
  width: 50px;
  border: 1px solid
    ${({ theme, isFocused }) => (isFocused ? theme.colors.primary.c80 : theme.colors.neutral.c40)};
  color: ${({ theme }) => theme.colors.neutral.c100};
`;
