import React from "react";
import {
  DescriptionItem,
  DescriptionItemLabel,
  DescriptionItemLeading,
  DescriptionItemTrailing,
  DescriptionItemValue,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ledgerhq/lumen-ui-react";
import { Information } from "@ledgerhq/lumen-ui-react/symbols";
import type { FeeResourceLabel } from "../types";

// The row sits in a card that takes clicks and Enter as a pick.
const keepFromCard = (event: React.SyntheticEvent) => event.stopPropagation();

type FeeResourceRowProps = FeeResourceLabel & Readonly<{ id: string; value: string }>;

export function FeeResourceRow({ id, label, description, value }: FeeResourceRowProps) {
  return (
    <DescriptionItem size="sm" data-testid={`send-fee-payment-resource-${id}`}>
      <DescriptionItemLeading>
        <DescriptionItemLabel>{label}</DescriptionItemLabel>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="inline-flex cursor-help text-muted"
              aria-label={label}
              onClick={keepFromCard}
              onKeyDown={keepFromCard}
              data-testid={`send-fee-payment-resource-${id}-info`}
            >
              <Information size={16} />
            </button>
          </TooltipTrigger>
          <TooltipContent>{description}</TooltipContent>
        </Tooltip>
      </DescriptionItemLeading>
      <DescriptionItemTrailing>
        <DescriptionItemValue>{value}</DescriptionItemValue>
      </DescriptionItemTrailing>
    </DescriptionItem>
  );
}
