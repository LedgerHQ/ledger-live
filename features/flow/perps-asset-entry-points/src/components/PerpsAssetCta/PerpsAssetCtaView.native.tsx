import React from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardFooter,
  CardFooterActions,
  CardHeader,
  CardLeading,
  Spot,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-rnative";
import { Infinite } from "@ledgerhq/lumen-ui-rnative/symbols";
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
    <Box testID={PERPS_ASSET_CTA_TEST_IDS.section}>
      <Subheader>
        <SubheaderRow lx={{ marginBottom: "s12" }}>
          <SubheaderTitle>{sectionTitle}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <Card onPress={onOpen}>
        <CardHeader>
          <CardLeading>
            <Spot icon={Infinite} />
            <CardContent>
              <CardContentTitle>{cardTitle}</CardContentTitle>
              <CardContentDescription>{description}</CardContentDescription>
            </CardContent>
          </CardLeading>
        </CardHeader>
        <CardFooter appearance="no-background">
          <CardFooterActions lx={{ width: "full" }}>
            <Button
              appearance="base"
              size="md"
              isFull
              accessible={false}
              pointerEvents="none"
              testID={PERPS_ASSET_CTA_TEST_IDS.button}
            >
              {actionLabel}
            </Button>
          </CardFooterActions>
        </CardFooter>
      </Card>
    </Box>
  );
}
