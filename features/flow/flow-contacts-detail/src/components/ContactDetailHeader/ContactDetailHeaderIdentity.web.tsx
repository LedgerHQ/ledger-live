import React from "react";
import type { ContactAvatarProps } from "@features/platform-contacts";
import type { ContactDetailViewProps } from "../../ContactDetailView.types";
import { ContactDetailAvatar } from "../ContactDetailAvatar";
import { ContactDetailName } from "../ContactDetailName";

type ContactDetailHeaderIdentityProps = Readonly<{
  contact: ContactDetailViewProps["contact"];
  meAvatarUrl: ContactAvatarProps["meAvatarUrl"];
  name: string;
  addressCount: string;
  isCollapsed: boolean;
  compactContentRight: string;
}>;

export function ContactDetailHeaderIdentity({
  contact,
  meAvatarUrl,
  name,
  addressCount,
  isCollapsed,
  compactContentRight,
}: ContactDetailHeaderIdentityProps): React.ReactNode {
  return (
    <>
      <div
        className={`absolute motion-safe:transition-[top,left,transform] motion-safe:duration-[400ms] motion-safe:ease-in-out motion-reduce:transition-none ${
          isCollapsed ? "left-16 top-1/2 -translate-y-1/2" : "left-1/2 top-0 -translate-x-1/2"
        }`}
      >
        <ContactDetailAvatar
          contact={contact}
          meAvatarUrl={meAvatarUrl}
          size={isCollapsed ? "md" : "xl"}
        />
      </div>
      <div
        className={`absolute flex min-w-0 flex-col gap-4 motion-safe:transition-[top,left,right,transform] motion-safe:duration-[400ms] motion-safe:ease-in-out motion-reduce:transition-none ${
          isCollapsed
            ? `left-80 top-1/2 -translate-y-1/2 items-start ${compactContentRight}`
            : "left-0 top-[88px] w-full items-center"
        }`}
      >
        <div className={`flex min-w-0 flex-col gap-4 ${isCollapsed ? "" : "w-full items-center"}`}>
          <ContactDetailName
            name={name}
            size={isCollapsed ? "heading-5-semi-bold" : "heading-3-semi-bold"}
          />
          <p
            className="body-2 text-muted"
            data-testid={isCollapsed ? undefined : "contacts-detail-address-count"}
          >
            {addressCount}
          </p>
        </div>
      </div>
    </>
  );
}
