import React from "react";
import {
  Card,
  CardContent,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
} from "@ledgerhq/lumen-ui-rnative";
import { ChevronRight } from "@ledgerhq/lumen-ui-rnative/symbols";
import { setupInfoTestIds } from "../../../../../testIds";
import type { InfoCardProps } from "../types";

export function InfoCard({ title, onPress }: InfoCardProps) {
  return (
    <Card type="interactive" onPress={onPress} testID={setupInfoTestIds.card}>
      <CardHeader>
        <CardLeading>
          <CardContent>
            <CardContentTitle>{title}</CardContentTitle>
          </CardContent>
        </CardLeading>
        <CardTrailing>
          <ChevronRight size={24} color="muted" testID={setupInfoTestIds.cardChevron} />
        </CardTrailing>
      </CardHeader>
    </Card>
  );
}
