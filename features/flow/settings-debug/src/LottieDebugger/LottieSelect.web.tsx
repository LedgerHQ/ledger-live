import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemContent,
  SelectItemDescription,
  SelectItemText,
  SelectList,
  SelectTrigger,
} from "@ledgerhq/lumen-ui-react";
import type { LottieSelectViewProps } from "./LottieDebugger.types";

export function LottieSelect({ label, items, value, onSelect, testID }: LottieSelectViewProps) {
  return (
    <Select items={items} value={value} onValueChange={onSelect}>
      <SelectTrigger label={label} aria-label={label} data-testid={testID} />
      <SelectContent>
        <SelectList
          renderItem={item => (
            <SelectItem key={item.value} value={item.value}>
              {item.description ? (
                <SelectItemContent>
                  <SelectItemText>{item.label}</SelectItemText>
                  <SelectItemDescription>{item.description}</SelectItemDescription>
                </SelectItemContent>
              ) : (
                <SelectItemText>{item.label}</SelectItemText>
              )}
            </SelectItem>
          )}
        />
      </SelectContent>
    </Select>
  );
}
