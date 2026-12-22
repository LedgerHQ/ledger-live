import type { ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@ledgerhq/lumen-ui-react";

type StatusPopoverProps = Readonly<{
  statusTrigger: ReactNode;
  status?: ReactNode;
  openToolCount: number;
}>;

/** The popover of the top bar status button: the host draws the trigger and the details, the shell counts the open tools. */
export function StatusPopover({ statusTrigger, status, openToolCount }: StatusPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger
        render={props => (
          <button
            {...props}
            type="button"
            aria-label="Status"
            className="flex items-center rounded-full"
            data-testid="status-popover-trigger"
          >
            {statusTrigger}
          </button>
        )}
      />
      <PopoverContent align="end" data-testid="status-popover-content">
        <div className="flex flex-col gap-12">
          {status ? (
            <div data-testid="status-popover-slot" className="flex flex-wrap items-center gap-8">
              {status}
            </div>
          ) : null}
          <p data-testid="status-popover-count" className="body-3 text-muted">
            {openToolCount === 1 ? "1 tool open" : `${openToolCount} tools open`}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
