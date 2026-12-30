import React from "react";
import {
  Box,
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
} from "@ledgerhq/lumen-ui-rnative";
import { CoinsAddPlus } from "@ledgerhq/lumen-ui-rnative/symbols";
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
    <Box testID={BORROW_ASSET_CTA_TEST_IDS.section}>
      <Subheader>
        <SubheaderRow lx={{ marginBottom: "s12" }}>
          <SubheaderTitle>{sectionTitle}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <Card onPress={onOpen}>
        <CardHeader>
          <CardLeading>
            <Spot icon={CoinsAddPlus} />
            <CardContent>
              <CardContentTitle testID={BORROW_ASSET_CTA_TEST_IDS.title}>
                {cardTitle}
              </CardContentTitle>
              <CardContentDescription>{description}</CardContentDescription>
            </CardContent>
          </CardLeading>
          <CardTrailing>
            <Button
              appearance="base"
              size="sm"
              accessible={false}
              pointerEvents="none"
              testID={BORROW_ASSET_CTA_TEST_IDS.button}
            >
              {actionLabel}
            </Button>
          </CardTrailing>
        </CardHeader>
      </Card>
    </Box>
  );
}
