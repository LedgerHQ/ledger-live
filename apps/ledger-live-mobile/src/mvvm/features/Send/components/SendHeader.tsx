import React from "react";
import { View, Pressable } from "react-native";
import {
  AddressInput,
  IconButton,
  NavBar,
  NavBarBackButton,
  NavBarContent,
  NavBarDescription,
  NavBarTitle,
  NavBarTrailing,
} from "@ledgerhq/lumen-ui-rnative";
import { useStyleSheet } from "@ledgerhq/lumen-ui-rnative/styles";
import { Close } from "@ledgerhq/lumen-ui-rnative/symbols";

import { useTranslation } from "~/context/Locale";

import { AddressDisclaimer } from "./AddressDisclaimer";
import { RecipientContactRow } from "./RecipientContactRow";
import { useRecipientInputAutoFocus } from "../hooks/useRecipientInputAutoFocus";
import { useSendHeaderViewModel } from "../hooks/useSendHeaderViewModel";

type SendHeaderProps = Readonly<{
  headerRight?: React.ReactNode;
}>;

/** Width reserved on the right of the address row for the info icon. */
const DISCLAIMER_HIT_AREA = 56;

export function SendHeader({ headerRight }: SendHeaderProps) {
  const { t } = useTranslation();
  const viewModel = useSendHeaderViewModel();
  const recipientInputRef = useRecipientInputAutoFocus(viewModel.isRecipientStep);
  const styles = useStyleSheet(
    theme => ({
      addressInputContainer: {
        marginTop: theme.spacings.s8,
        paddingHorizontal: theme.spacings.s16,
        position: "relative",
      },
      addressValue: {
        color: theme.colors.text.base,
      },
      editOverlay: {
        position: "absolute",
        top: 0,
        left: 0,
        right: viewModel.recipientContact ? 0 : DISCLAIMER_HIT_AREA,
        bottom: 0,
      },
    }),
    [viewModel.recipientContact],
  );

  return (
    <>
      <NavBar density="compact">
        {viewModel.canGoBack ? (
          <NavBarBackButton
            onPress={viewModel.handleBackPress}
            accessibilityLabel={t("common.back")}
          />
        ) : null}
        <NavBarContent>
          {viewModel.showTitle && viewModel.title ? (
            <NavBarTitle>{viewModel.title}</NavBarTitle>
          ) : null}
          {viewModel.descriptionText ? (
            <NavBarDescription>{viewModel.descriptionText}</NavBarDescription>
          ) : null}
        </NavBarContent>
        {viewModel.showHeaderRight && (
          <NavBarTrailing>
            {headerRight ?? (
              <IconButton
                appearance="no-background"
                size="md"
                icon={Close}
                accessibilityLabel={t("common.close")}
                onPress={viewModel.handleClose}
              />
            )}
          </NavBarTrailing>
        )}
      </NavBar>
      {viewModel.showRecipientInput ? (
        <View style={styles.addressInputContainer}>
          {viewModel.isRecipientStep ? (
            <AddressInput
              ref={recipientInputRef}
              testID="recipient-input"
              prefix={t("send.newSendFlow.to")}
              value={viewModel.recipientSearch.value}
              onChangeText={viewModel.handleRecipientInputChange}
              onClear={viewModel.clearRecipientSearch}
              onQrCodeClick={viewModel.handleQrCodeClick}
              placeholder={viewModel.recipientPlaceholder}
            />
          ) : (
            <>
              {viewModel.recipientContact ? (
                <RecipientContactRow
                  contact={viewModel.recipientContact}
                  meAvatarUrl={viewModel.meAvatarUrl}
                  label={t("send.newSendFlow.to")}
                  value={viewModel.formattedAddress}
                />
              ) : (
                <AddressInput
                  prefix={t("send.newSendFlow.to")}
                  value={viewModel.formattedAddress}
                  editable={false}
                  hideClearButton
                  placeholder={viewModel.recipientPlaceholder}
                  inputStyle={styles.addressValue}
                  suffix={<AddressDisclaimer />}
                />
              )}
              <Pressable
                style={styles.editOverlay}
                accessibilityRole="button"
                accessibilityLabel={t("send.newSendFlow.editRecipientAccessibilityLabel")}
                onPress={viewModel.handleRecipientInputPress}
              />
            </>
          )}
        </View>
      ) : null}
    </>
  );
}
