import React from "react";
import { Avatar, Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { ContactAvatar, type ContactAvatarProps } from "@features/platform-contacts";
import { useTranslation } from "@shared/i18n";
import type { PaySuccessRecipient } from "./PaySuccess.types";

const AVATAR_SIZE = "xl";

export type PaySuccessHeroProps = Readonly<{
  recipient?: PaySuccessRecipient;
  recipientLabel: string;
  amountFormatted: string;
  meAvatarUrl?: ContactAvatarProps["meAvatarUrl"];
}>;

export function PaySuccessHero({
  recipient,
  recipientLabel,
  amountFormatted,
  meAvatarUrl,
}: PaySuccessHeroProps) {
  const { t } = useTranslation();

  return (
    <Box lx={{ alignItems: "center", gap: "s24" }}>
      {recipient ? (
        <ContactAvatar
          contactId={recipient.id}
          name={recipient.name}
          isMe={recipient.isMe}
          meAvatarUrl={meAvatarUrl}
          size={AVATAR_SIZE}
        />
      ) : (
        <Avatar size={AVATAR_SIZE} />
      )}
      <Box lx={{ alignItems: "center", gap: "s8" }}>
        <Text
          typography="heading2SemiBold"
          lx={{ color: "base", textAlign: "center" }}
          testID="pay-success-title"
        >
          {t("payTab.contacts.paySuccess.title", { recipient: recipientLabel })}
        </Text>
        <Text typography="heading2SemiBold" lx={{ color: "base", textAlign: "center" }}>
          {amountFormatted}
        </Text>
      </Box>
    </Box>
  );
}
