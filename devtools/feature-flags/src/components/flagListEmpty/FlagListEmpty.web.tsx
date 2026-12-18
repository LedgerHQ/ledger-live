import { Spot } from "@ledgerhq/lumen-ui-react";
import { Search } from "@ledgerhq/lumen-ui-react/symbols";

export interface FlagListEmptyProps {
  readonly message?: string;
}

export function FlagListEmpty({ message = "No matching feature flags" }: FlagListEmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-12 py-48 text-center">
      <Spot appearance="muted" size={48} icon={Search} />
      <span className="body-2 text-muted">{message}</span>
    </div>
  );
}
