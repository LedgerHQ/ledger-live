import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectItemContent,
  SelectItemText,
  SelectList,
  SelectSearch,
  SelectTrigger,
  TextInput,
} from "@ledgerhq/lumen-ui-react";
import { Plus } from "@ledgerhq/lumen-ui-react/symbols";

export type NetworkItem = Readonly<{ value: string; label: string }>;

type GeneratorToolbarProps = Readonly<{
  networks: readonly NetworkItem[];
  network: string;
  onNetworkChange: (network: string) => void;
  count: string;
  maxCount: number;
  onCountChange: (count: string) => void;
  operationCount: string;
  maxOperations: number;
  onOperationCountChange: (value: string) => void;
  onGenerate: () => void;
}>;

export function GeneratorToolbar({
  networks,
  network,
  onNetworkChange,
  count,
  maxCount,
  onCountChange,
  operationCount,
  maxOperations,
  onOperationCountChange,
  onGenerate,
}: GeneratorToolbarProps) {
  return (
    <div className="flex flex-wrap items-end gap-12 p-16 border-b border-muted-subtle shrink-0">
      <div className="w-208">
        <Select
          items={[...networks]}
          value={network}
          onValueChange={value => {
            if (value) onNetworkChange(value);
          }}
        >
          <SelectTrigger label="Asset" aria-label="Asset" />
          <SelectContent className="bg-muted">
            <SelectSearch placeholder="Search an asset" />
            <SelectList
              className="scrollbar-custom max-h-[376px] overflow-y-auto [scrollbar-gutter:stable]"
              renderItem={item => (
                <SelectItem key={item.value} value={item.value}>
                  <SelectItemContent>
                    <SelectItemText>{item.label}</SelectItemText>
                  </SelectItemContent>
                </SelectItem>
              )}
            />
          </SelectContent>
        </Select>
      </div>
      <div className="w-96">
        <TextInput
          label="Count"
          type="number"
          min={1}
          max={maxCount}
          value={count}
          hideClearButton
          onChange={event => onCountChange(event.target.value)}
        />
      </div>
      <div className="w-176">
        <TextInput
          label="Operations per account"
          type="number"
          min={1}
          max={maxOperations}
          placeholder="random"
          value={operationCount}
          onChange={event => onOperationCountChange(event.target.value)}
        />
      </div>
      <Button appearance="accent" size="md" icon={Plus} onClick={onGenerate}>
        Generate
      </Button>
    </div>
  );
}
