import React from "react";
import {
  Card,
  CardContent,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
} from "@ledgerhq/lumen-ui-react";
import { ChevronRight } from "@ledgerhq/lumen-ui-react/symbols";
import { setupInfoTestIds } from "../../../../../testIds";
import {
  SETUP_CARD_CLASS_NAME,
  SETUP_CARD_PRESSED_CLASS_NAME,
} from "../../../../../logic/setupCardClassNames";
import type { InfoCardProps } from "../types";

export function InfoCard({
  title,
  onPress,
  ref,
}: InfoCardProps & { ref?: React.Ref<HTMLDivElement> }) {
  return (
    <Card
      ref={ref}
      type="interactive"
      onClick={onPress}
      className={`h-48 ${SETUP_CARD_CLASS_NAME} ${SETUP_CARD_PRESSED_CLASS_NAME}`}
      data-testid={setupInfoTestIds.card}
    >
      <CardHeader>
        <CardLeading>
          <CardContent>
            <CardContentTitle>{title}</CardContentTitle>
          </CardContent>
        </CardLeading>
        <CardTrailing>
          <ChevronRight size={24} data-testid={setupInfoTestIds.cardChevron} />
        </CardTrailing>
      </CardHeader>
    </Card>
  );
}
