import { cn } from "@ledgerhq/lumen-design-core/cn";
import { FlagEnableIndicator } from "../flagEnableIndicator/FlagEnableIndicator";
import { Pill } from "../pill/Pill";
import { isActiveFlagParam } from "./flagParams";
import type { FlagParam } from "./flagParams";

export interface FlagParamsListProps {
  readonly params: readonly FlagParam[];
}

function FlagParamValue({ param }: Readonly<{ param: FlagParam }>) {
  if (param.state === "on" || param.state === "off") {
    return <FlagEnableIndicator enabled={param.state === "on"} />;
  }
  return (
    <span
      title={param.text}
      className={cn(
        "body-3 truncate font-mono",
        param.state === "empty" ? "text-muted" : "text-base",
      )}
    >
      {param.text}
    </span>
  );
}

export function FlagParamsList({ params }: FlagParamsListProps) {
  if (params.length === 0) return null;
  const activeCount = params.filter(isActiveFlagParam).length;

  return (
    <section aria-label="Params" className="flex flex-col rounded-md bg-canvas-muted py-8">
      <div className="flex items-center justify-between px-16 py-8">
        <span className="body-2-semi-bold text-base">Params</span>
        <span className="body-3 text-muted">
          {activeCount} active of {params.length}
        </span>
      </div>
      <ul className="flex flex-col">
        {params.map(param => (
          <li key={param.key} className="flex items-center justify-between gap-16 px-16 py-8">
            <span
              className={cn(
                "body-3 shrink-0 font-mono",
                isActiveFlagParam(param) ? "text-base" : "text-muted",
              )}
            >
              {param.key}
            </span>
            <div className="flex min-w-0 items-center gap-8">
              {param.differsFromDefault && (
                <Pill variant="active" size={4}>
                  changed
                </Pill>
              )}
              <FlagParamValue param={param} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
