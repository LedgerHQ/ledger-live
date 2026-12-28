import React, { useMemo } from "react";
import type { AccountNotice } from "../../model/types";
import { AccountNotices } from "../AccountNotices";

type Props = Readonly<{
  link: string;
  onOpenLink: (link: string) => void;
  testID?: string;
}>;

const noop = () => undefined;

export function AccountGeoRestrictionBanner({ link, onOpenLink, testID }: Props) {
  const notices = useMemo<readonly AccountNotice[]>(
    () => [{ id: "geoRestricted", action: { type: "learnMore", link } }],
    [link],
  );

  return (
    <AccountNotices notices={notices} onOpenLink={onOpenLink} onOpenPerps={noop} testID={testID} />
  );
}
