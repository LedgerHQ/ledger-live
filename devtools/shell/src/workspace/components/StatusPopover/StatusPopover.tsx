import type { ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@ledgerhq/lumen-ui-react";

type StatusPopoverProps = Readonly<{
  statusTrigger: ReactNode;
  status?: ReactNode;
}>;

const TRIGGER_CLASS =
  "flex h-40 max-w-224 items-center rounded-full bg-muted-transparent px-16 body-2 text-base";

/** The top bar status: the host draws the indicator, and the details it opens on, if any. */
export function StatusPopover({ statusTrigger, status }: StatusPopoverProps) {
  if (!status) {
    return (
      <span data-testid="status-indicator" className={TRIGGER_CLASS}>
        {statusTrigger}
      </span>
    );
  }
  return (
    <Popover>
      <PopoverTrigger
        render={props => (
          <button
            {...props}
            type="button"
            aria-label="Status"
            className={`${TRIGGER_CLASS} hover:bg-muted-transparent-hover active:bg-muted-transparent-pressed focus-visible:outline-2 focus-visible:outline-focus`}
            data-testid="status-popover-trigger"
          >
            {statusTrigger}
          </button>
        )}
      />
      <PopoverContent align="end" data-testid="status-popover-content">
        <div data-testid="status-popover-slot" className="flex max-w-320 flex-col gap-8 text-base">
          {status}
        </div>
      </PopoverContent>
    </Popover>
  );
}
