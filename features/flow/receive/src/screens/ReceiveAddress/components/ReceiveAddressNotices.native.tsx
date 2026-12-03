import React from "react";
import { Banner, Box, Button } from "@ledgerhq/lumen-ui-rnative";
import type { ReceiveAddressNoticesProps } from "./ReceiveAddressNotices.types";

type NoticeAction = ReceiveAddressNoticesProps["notices"][number]["action"];

const renderAction = (action: NoticeAction) =>
  action ? (
    <Button appearance="transparent" size="sm" onPress={action.onPress}>
      {action.label}
    </Button>
  ) : undefined;

export function ReceiveAddressNotices({ notices }: ReceiveAddressNoticesProps) {
  if (notices.length === 0) return null;

  return (
    <Box lx={{ gap: "s8" }} testID="receive-address-notices">
      {notices.map(notice => (
        <Banner
          key={notice.id}
          appearance={notice.tone}
          description={notice.text}
          primaryAction={renderAction(notice.action ?? notice.learnMore)}
          secondaryAction={notice.action ? renderAction(notice.learnMore) : undefined}
          testID={`receive-address-notice-${notice.id}`}
        />
      ))}
    </Box>
  );
}
