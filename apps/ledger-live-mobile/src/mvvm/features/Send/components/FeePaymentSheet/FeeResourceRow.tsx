import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Box,
  DescriptionItem,
  DescriptionItemLabel,
  DescriptionItemLeading,
  DescriptionItemTrailing,
  DescriptionItemValue,
  InteractiveIcon,
  Text,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ledgerhq/lumen-ui-rnative";
import { Information } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { FeeResourceLabel } from "./types";

type FeeResourceRowProps = FeeResourceLabel & Readonly<{ id: string; value: string }>;

export function FeeResourceRow({ id, label, description, value }: FeeResourceRowProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <DescriptionItem size="sm" testID={`send-fee-payment-resource-${id}`}>
      <DescriptionItemLeading>
        <DescriptionItemLabel>{label}</DescriptionItemLabel>
        <Tooltip>
          <TooltipTrigger asChild>
            <InteractiveIcon
              icon={Information}
              size={16}
              iconType="stroked"
              accessibilityLabel={label}
              testID={`send-fee-payment-resource-${id}-info`}
            />
          </TooltipTrigger>
          <TooltipContent
            title={label}
            content={
              <Box style={{ paddingBottom: bottom + 24 }}>
                <Text typography="body1" lx={{ color: "base" }}>
                  {description}
                </Text>
              </Box>
            }
          />
        </Tooltip>
      </DescriptionItemLeading>
      <DescriptionItemTrailing>
        <DescriptionItemValue>{value}</DescriptionItemValue>
      </DescriptionItemTrailing>
    </DescriptionItem>
  );
}
