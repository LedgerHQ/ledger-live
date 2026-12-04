import React, { memo, useCallback } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { readClipboard } from "@shared/clipboard";
import { Transaction } from "@ledgerhq/live-common/generated/types";
import TranslatedError from "~/components/TranslatedError";
import SupportLinkError from "~/components/SupportLinkError";
import LText from "~/components/LText";
import RecipientInput from "~/components/RecipientInput";
import { useTranslation } from "~/context/Locale";

type Props = {
  onChangeText: (value: string) => void;
  onRecipientFieldFocus: () => void;
  transaction: Transaction;
  warning?: Error | null;
  error?: Error | null;
};

const RecipientRow = ({
  onChangeText,
  onRecipientFieldFocus,
  transaction,
  warning,
  error,
}: Props) => {
  const { i18n } = useTranslation();
  const onPaste = useCallback(async () => {
    onChangeText(await readClipboard());
  }, [onChangeText]);

  const shownIssue = error || warning;
  const hasDescription = !!shownIssue && i18n.exists(`errors.${shownIssue.name}.description`);
  const issueColor = error ? "alert" : "orange";

  return (
    <>
      <View style={styles.inputWrapper}>
        <RecipientInput
          onPaste={onPaste}
          onFocus={onRecipientFieldFocus}
          onChangeText={onChangeText}
          value={transaction.recipient}
        />
      </View>
      {shownIssue && (
        <>
          <LText style={[styles.warningBox]} color={issueColor} testID="send-recipient-error">
            <TranslatedError error={shownIssue} />
          </LText>
          {hasDescription && (
            <LText
              style={[styles.warningBox]}
              color={issueColor}
              testID="send-recipient-error-description"
            >
              <TranslatedError error={shownIssue} field="description" />
            </LText>
          )}
          <View
            style={{
              display: "flex",
              alignItems: "flex-start",
            }}
          >
            <SupportLinkError error={shownIssue} type="alert" />
          </View>
        </>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  warningBox: {
    marginTop: 8,
    ...Platform.select({
      android: {
        marginLeft: 6,
      },
    }),
  },
  inputWrapper: {
    marginTop: 32,
    flexDirection: "row",
    alignItems: "center",
  },
});

export default memo(RecipientRow);
