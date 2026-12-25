import React from "react";
import { Avatar } from "@ledgerhq/lumen-ui-react";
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
    <div className="flex flex-col items-center gap-24">
      {recipient ? (
        <ContactAvatar
          contactId={recipient.id}
          name={recipient.name}
          isMe={recipient.isMe}
          meAvatarUrl={meAvatarUrl}
          size={AVATAR_SIZE}
          ariaHidden
        />
      ) : (
        <Avatar size={AVATAR_SIZE} aria-hidden />
      )}
      <div className="flex flex-col items-center gap-8">
        <h3 className="text-center heading-3-semi-bold">
          {t("payTab.contacts.paySuccess.title", { recipient: recipientLabel })}
        </h3>
        <h3 className="text-center heading-3-semi-bold">{amountFormatted}</h3>
      </div>
    </div>
  );
}
