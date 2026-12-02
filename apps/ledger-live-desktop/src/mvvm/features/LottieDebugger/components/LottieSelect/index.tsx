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

type LottieSelectItem = Readonly<{ value: string; label: string; description?: string }>;

type LottieSelectProps = Readonly<{
  label: string;
  items: LottieSelectItem[];
  value: string;
  onValueChange: (value: string | null) => void;
  testId: string;
}>;

export function LottieSelect({ label, items, value, onValueChange, testId }: LottieSelectProps) {
  return (
    <Select items={items} value={value} onValueChange={onValueChange}>
      <SelectTrigger label={label} aria-label={label} data-testid={testId} />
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
