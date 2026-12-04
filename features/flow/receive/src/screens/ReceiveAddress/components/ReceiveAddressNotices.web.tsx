import React from "react";
import { Banner, Button } from "@ledgerhq/lumen-ui-react";
import type { ReceiveAddressNoticesProps } from "./ReceiveAddressNotices.types";

type NoticeAction = ReceiveAddressNoticesProps["notices"][number]["action"];

const renderAction = (action: NoticeAction) =>
  action ? (
    <Button appearance="transparent" size="sm" onClick={action.onPress}>
      {action.label}
    </Button>
  ) : undefined;

export function ReceiveAddressNotices({ notices }: ReceiveAddressNoticesProps) {
  if (notices.length === 0) return null;

  return (
    <div className="flex flex-col gap-8" data-testid="receive-address-notices">
      {notices.map(notice => (
        <Banner
          key={notice.id}
          appearance={notice.tone}
          description={notice.text}
          primaryAction={renderAction(notice.action ?? notice.learnMore)}
          secondaryAction={notice.action ? renderAction(notice.learnMore) : undefined}
          data-testid={`receive-address-notice-${notice.id}`}
        />
      ))}
    </div>
  );
}
