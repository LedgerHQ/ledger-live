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
import { CoinsAddPlus } from "@ledgerhq/lumen-ui-react/symbols";
import type { BorrowAssetCtaViewProps } from "./BorrowAssetCtaView.types";
import { BORROW_ASSET_CTA_TEST_IDS } from "../../internals";

export function BorrowAssetCtaView({
  sectionTitle,
  cardTitle,
  description,
  actionLabel,
  onOpen,
}: BorrowAssetCtaViewProps) {
  return (
    <div className="flex flex-col gap-12" data-testid={BORROW_ASSET_CTA_TEST_IDS.section}>
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle>{sectionTitle}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <Card onClick={onOpen}>
        <CardHeader>
          <CardLeading>
            <Spot icon={CoinsAddPlus} />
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
                  data-testid={BORROW_ASSET_CTA_TEST_IDS.button}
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
