import { Button } from "@ledgerhq/lumen-ui-react";
import { copy } from "./copy";
import { ToastCaseCard } from "./ToastCaseCard";
import type { ToastsViewProps } from "./ToastsView.types";

export function ToastsView({ groups, onDismissAll }: ToastsViewProps) {
  return (
    <div className="flex flex-col gap-24 p-16">
      <header className="flex items-center justify-between gap-12">
        <span className="body-3 text-muted">{copy.hint}</span>
        <Button size="sm" appearance="gray" className="text-interactive" onClick={onDismissAll}>
          {copy.dismissAll}
        </Button>
      </header>
      {groups.map(group => (
        <section key={group.id} aria-label={group.title} className="flex flex-col gap-8">
          <h3 className="body-2-semi-bold text-base">{group.title}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-8">
            {group.cases.map(toastCase => (
              <ToastCaseCard key={toastCase.id} toastCase={toastCase} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
