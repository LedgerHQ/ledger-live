import { useId } from "react";
import { Tag } from "@ledgerhq/lumen-ui-react";
import type { ToastCase } from "./cases";

export function ToastCaseCard({ toastCase }: Readonly<{ toastCase: ToastCase }>) {
  const isUnavailable = Boolean(toastCase.unavailableReason);
  const labelId = useId();
  const descriptionId = useId();

  return (
    <button
      type="button"
      aria-labelledby={labelId}
      aria-describedby={descriptionId}
      disabled={isUnavailable}
      onClick={toastCase.run}
      className="flex min-w-0 cursor-pointer flex-col gap-8 rounded-md bg-surface p-12 text-left hover:bg-surface-hover active:bg-surface-pressed focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-surface"
    >
      <span className="flex items-center justify-between gap-8">
        <span id={labelId} className={isUnavailable ? "body-2 text-disabled" : "body-2 text-base"}>
          {toastCase.label}
        </span>
        <Tag size="sm" appearance="gray" label={toastCase.tag} />
      </span>
      <span id={descriptionId} className="body-3 text-muted">
        {isUnavailable ? toastCase.unavailableReason : toastCase.description}
      </span>
    </button>
  );
}
