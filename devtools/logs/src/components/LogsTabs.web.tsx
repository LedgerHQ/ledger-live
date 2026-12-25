import { useState } from "react";
import { DotCount, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import type { LogsAnalysis } from "../model/analyzeLogs";
import type { LogEntry } from "../model/logEntry";
import type { LogsToolProps } from "../logs/Logs.types";
import { AccountsTab } from "./AccountsTab";
import { ApdusTab } from "./ApdusTab";
import { DataInspector } from "./DataInspector";
import { DeviceTab } from "./DeviceTab";
import { RawLogsTable } from "./RawLogsTable";
import { TransactionsTab } from "./TransactionsTab";

type LogsTabsProps = Readonly<{
  entries: readonly LogEntry[];
  analysis: LogsAnalysis;
  onOpenUrl: LogsToolProps["onOpenUrl"];
}>;

export function LogsTabs({ entries, analysis, onOpenUrl }: LogsTabsProps) {
  const { accountIds, apdus, transactions, errors, device, installedApps, experimentalEnvs } =
    analysis;
  const hasDeviceTab =
    device !== undefined ||
    installedApps.length > 0 ||
    experimentalEnvs.length > 0 ||
    analysis.userAgent !== "";

  const tabs = [
    { id: "raw", label: "Raw logs", count: entries.length, isShown: true },
    { id: "accounts", label: "Accounts", count: accountIds.length, isShown: accountIds.length > 0 },
    { id: "device", label: "Device", count: undefined, isShown: hasDeviceTab },
    { id: "apdus", label: "APDUs", count: apdus.length, isShown: apdus.length > 0 },
    {
      id: "transactions",
      label: "Transactions",
      count: transactions.length,
      isShown: transactions.length > 0,
    },
    { id: "errors", label: "Errors", count: errors.length, isShown: errors.length > 0 },
  ].filter(({ isShown }) => isShown);

  const [selected, setSelected] = useState("raw");
  const activeTab = tabs.some(({ id }) => id === selected) ? selected : "raw";

  return (
    <>
      <SegmentedControl
        tabLayout="fit"
        selectedValue={activeTab}
        onSelectedChange={setSelected}
        aria-label="Logs sections"
        className="shrink-0"
      >
        {tabs.map(({ id, label, count }) => (
          <SegmentedControlButton
            key={id}
            value={id}
            trailingContent={count === undefined ? undefined : <DotCount value={count} />}
          >
            {label}
          </SegmentedControlButton>
        ))}
      </SegmentedControl>
      {activeTab === "raw" ? (
        <RawLogsTable entries={entries} />
      ) : (
        <div className="min-h-0 flex-1 overflow-auto scrollbar-custom">
          {activeTab === "accounts" && <AccountsTab ids={accountIds} onOpenUrl={onOpenUrl} />}
          {activeTab === "device" && <DeviceTab analysis={analysis} />}
          {activeTab === "apdus" && <ApdusTab apdus={apdus} />}
          {activeTab === "transactions" && <TransactionsTab transactions={transactions} />}
          {activeTab === "errors" && (
            <div className="flex flex-col gap-8">
              {errors.map(({ index, time, message, raw }) => (
                <div key={index} className="rounded-lg border border-muted-subtle p-16">
                  <p className="body-4 text-muted">
                    #{index} {time}
                  </p>
                  <p className="font-mono body-3 break-all">{message}</p>
                  <DataInspector data={raw.error} expandLevel={3} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
