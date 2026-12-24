import React from "react";
import { useTranslation } from "react-i18next";
import { Link, Tooltip, TooltipContent, TooltipTrigger } from "@ledgerhq/lumen-ui-react";
import { openURL } from "~/renderer/linking";

type Props = Readonly<{
  label: string;
  explorerUrl?: string;
  testID: string;
}>;

export function IssuerLink({ label, explorerUrl, testID }: Props) {
  const { t } = useTranslation();

  if (!explorerUrl) return label;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Link
            href={explorerUrl}
            appearance="base"
            size="inherit"
            underline={false}
            onClick={event => {
              event.preventDefault();
              openURL(explorerUrl);
            }}
            data-testid={testID}
          >
            {label}
          </Link>
        }
      />
      <TooltipContent>{t("xrp.addToken.review.viewIssuer")}</TooltipContent>
    </Tooltip>
  );
}
