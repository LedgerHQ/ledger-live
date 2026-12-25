import { extraDataOf, type LogEntry } from "../model/logEntry";
import { DataInspector } from "./DataInspector";

export function TransactionsTab({ transactions }: Readonly<{ transactions: readonly LogEntry[] }>) {
  return (
    <div className="flex flex-col gap-8">
      {transactions.map(entry => {
        const extra = extraDataOf(entry);
        return (
          <div
            key={entry.index}
            className="flex flex-col gap-8 rounded-lg border border-muted-subtle p-16"
          >
            <pre className="overflow-auto font-mono body-4 text-base">{entry.message}</pre>
            {extra ? <DataInspector data={extra} /> : null}
          </div>
        );
      })}
    </div>
  );
}
