import React from "react";
import {
  DescriptionItem,
  DescriptionItemLabel,
  DescriptionItemLeading,
  DescriptionItemTrailing,
  DescriptionItemValue,
  Pressable,
} from "@ledgerhq/lumen-ui-rnative";
import type { DescriptionItemSize } from "@ledgerhq/lumen-ui-rnative";
import { ChevronRight } from "@ledgerhq/lumen-ui-rnative/symbols";
import { InfoTooltip } from "./InfoTooltip";

type Props = Readonly<{
  label: string;
  children: React.ReactNode;
  info?: string;
  accessory?: React.ReactNode;
  size?: DescriptionItemSize;
  onPress?: () => void;
  testID?: string;
  valueTestID?: string;
}>;

export function DetailRow(props: Props) {
  const { label, children, info, accessory, size, onPress, testID, valueTestID } = props;
  const item = (
    <DescriptionItem size={size} testID={onPress ? undefined : testID}>
      <DescriptionItemLeading>
        <DescriptionItemLabel>{label}</DescriptionItemLabel>
        {info ? <InfoTooltip title={label} info={info} /> : null}
      </DescriptionItemLeading>
      <DescriptionItemTrailing>
        <DescriptionItemValue testID={valueTestID}>{children}</DescriptionItemValue>
        {accessory}
        {onPress ? <ChevronRight size={16} color="muted" /> : null}
      </DescriptionItemTrailing>
    </DescriptionItem>
  );

  if (!onPress) return item;

  return (
    <Pressable onPress={onPress} testID={testID}>
      {item}
    </Pressable>
  );
}
