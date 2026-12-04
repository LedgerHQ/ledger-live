import React from "react";
import { Link } from "@ledgerhq/lumen-ui-rnative";

type Props = Readonly<{
  label: string;
  explorerUrl?: string;
  appearance: "base" | "gray";
  hasIcon: boolean;
  testID: string;
}>;

export function IssuerLink({ label, explorerUrl, appearance, hasIcon, testID }: Props) {
  return (
    <Link
      href={explorerUrl}
      appearance={appearance}
      size="sm"
      underline={false}
      isExternal={hasIcon && Boolean(explorerUrl)}
      testID={testID}
    >
      {label}
    </Link>
  );
}
