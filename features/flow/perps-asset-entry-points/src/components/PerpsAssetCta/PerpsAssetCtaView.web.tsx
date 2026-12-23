import React from "react";
import {
  Button,
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  Spot,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-react";
import { Infinite } from "@ledgerhq/lumen-ui-react/symbols";
import { PERPS_ASSET_CTA_TEST_IDS } from "../../internals";
import type { PerpsAssetCtaViewProps } from "./PerpsAssetCtaView.types";

export function PerpsAssetCtaView({
  sectionTitle,
  cardTitle,
  description,
  actionLabel,
  onOpen,
}: PerpsAssetCtaViewProps) {
  return (
    <div className="flex flex-col gap-12" data-testid={PERPS_ASSET_CTA_TEST_IDS.section}>
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle>{sectionTitle}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <Card onClick={onOpen}>
        <CardHeader>
          <CardLeading>
            <Spot icon={Infinite} />
            <CardContent>
              <CardContentTitle>{cardTitle}</CardContentTitle>
              <CardContentDescription>{description}</CardContentDescription>
            </CardContent>
          </CardLeading>
          <CardTrailing>
            <Button
              appearance="base"
              size="sm"
              render={
                <span // NOSONAR: decorative, the card is the control
                  role="presentation"
                  tabIndex={-1}
                  data-testid={PERPS_ASSET_CTA_TEST_IDS.button}
                />
              }
            >
              {actionLabel}
            </Button>
          </CardTrailing>
        </CardHeader>
      </Card>
    </div>
  );
}
