import React, { useCallback } from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft } from "@ledgerhq/lumen-ui-react/symbols";
import { OsUpdatesOrchestrator } from "@features/platform-device-os-update";
import {
  CloseConfirmation,
  OsUpdateStep,
  WhatsNewScreen,
} from "@features/flow-device-os-update/web";
import type { DebugDiscoveredDevice, OsUpdatesOrchestratorDebugViewModel } from "./types";

export function OsUpdatesOrchestratorDebugView(
  viewModel: Readonly<OsUpdatesOrchestratorDebugViewModel>,
) {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col p-8 pb-16"
      data-testid="os-updates-orchestrator-debug"
    >
      <header className="mb-14 grid grid-cols-[1fr_auto_1fr] items-center gap-x-4 py-6">
        <div className="flex min-w-0 justify-start">
          <Button size="sm" appearance="no-background" onClick={viewModel.onBack} icon={ArrowLeft}>
            Back
          </Button>
        </div>
        <span className="heading-2-semi-bold text-center text-base">OS update live flow</span>
        <div aria-hidden className="min-w-0" />
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-16 px-4">
        <Section
          title="Device & connection"
          subtitle="Connects straight to the device over WebHID, without the legacy flow and the bootloader recovery it runs. The session refresher is disabled, as it is for every reconnection the OS update performs."
        >
          <StatusRow label="Device id" value={viewModel.deviceId ?? "-"} />
          <StatusRow label="Session id" value={viewModel.sessionId ?? "-"} />
          <StatusRow
            label="Device status"
            value={viewModel.deviceStatus === null ? "-" : String(viewModel.deviceStatus)}
          />
          <div className="mt-8 flex flex-row flex-wrap gap-8">
            <Button size="md" appearance="base" onClick={viewModel.onToggleScan}>
              {viewModel.isScanning ? "Stop scanning" : "Scan for devices"}
            </Button>
            <Button
              size="md"
              appearance="gray"
              disabled={!viewModel.canDisconnect}
              onClick={viewModel.onDisconnect}
            >
              Disconnect
            </Button>
          </div>
          {viewModel.isScanning && viewModel.discoveredDevices.length === 0 ? (
            <span className="body-3 text-muted">Scanning…</span>
          ) : null}
          {viewModel.discoveredDevices.length > 0 ? (
            <div className="mt-8 flex flex-row flex-wrap gap-8">
              {viewModel.discoveredDevices.map(device => (
                <DiscoveredDeviceButton
                  key={device.id}
                  device={device}
                  disabled={viewModel.connectingDeviceId !== null}
                  onConnect={viewModel.onConnectDevice}
                />
              ))}
            </div>
          ) : null}
          {viewModel.connectionErrorMessage ? (
            <span className="body-3 text-error">{viewModel.connectionErrorMessage}</span>
          ) : null}
        </Section>

        <Section
          title="Backup storage"
          subtitle="Persisted in the local storage, one backup per device model, so it survives an app restart. Pre-checks treat a present backup as RestoreBackup. Create backup only asks what to do when the backup is expired."
        >
          <StatusRow label="Backup" value={viewModel.hasBackup ? "present" : "absent"} />
          <StatusRow label="Age" value={viewModel.backupAge ?? "-"} />
          <div className="mt-8 flex flex-row flex-wrap gap-8">
            <Button
              size="md"
              appearance="base"
              disabled={!viewModel.deviceId || viewModel.isBusy}
              onClick={viewModel.onSeedValidBackup}
            >
              Seed valid backup
            </Button>
            <Button
              size="md"
              appearance="base"
              disabled={!viewModel.deviceId || viewModel.isBusy}
              onClick={viewModel.onSeedExpiredBackup}
            >
              Seed expired backup
            </Button>
            <Button
              size="md"
              appearance="gray"
              disabled={!viewModel.deviceId || viewModel.isBusy || !viewModel.hasBackup}
              onClick={viewModel.onRemoveBackup}
            >
              Remove backup
            </Button>
          </div>
        </Section>

        <Section title="Run">
          <StatusRow label="Phase" value={viewModel.phase} />
          <div className="mt-8 flex flex-row flex-wrap gap-8">
            <Button
              size="md"
              appearance="base"
              disabled={!viewModel.canStart}
              onClick={viewModel.onStart}
            >
              Start
            </Button>
            <Button
              size="md"
              appearance="gray"
              disabled={!viewModel.canStop}
              onClick={viewModel.onStop}
            >
              Stop
            </Button>
          </div>
          {viewModel.errorMessage ? (
            <span className="body-3 text-error">{viewModel.errorMessage}</span>
          ) : null}
        </Section>
      </main>

      {viewModel.whatsNew ? (
        <WhatsNewScreen
          name={viewModel.whatsNew.name}
          version={viewModel.whatsNew.version}
          notes={viewModel.whatsNew.notes}
          onOpenReleaseNotes={viewModel.onOpenReleaseNotes}
          onStart={viewModel.onConfirmStart}
          onClose={viewModel.onStop}
        />
      ) : null}
      {viewModel.orchestratorRun ? (
        <OsUpdatesOrchestrator
          {...viewModel.orchestratorRun}
          renderStep={props => <OsUpdateStep {...props} />}
          renderCloseConfirmation={props => <CloseConfirmation {...props} />}
        />
      ) : null}
    </div>
  );
}

function Section({
  title,
  subtitle,
  children,
}: Readonly<{ title: string; subtitle?: string; children: React.ReactNode }>) {
  return (
    <section className="flex flex-col gap-8 rounded-lg bg-surface p-16">
      <span className="heading-5-semi-bold text-base">{title}</span>
      {subtitle ? <span className="body-3 text-muted">{subtitle}</span> : null}
      {children}
    </section>
  );
}

function StatusRow({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="flex flex-row items-center justify-between gap-8 py-4">
      <span className="body-3 text-muted">{label}</span>
      <span className="body-3-semi-bold text-base">{value}</span>
    </div>
  );
}

function DiscoveredDeviceButton({
  device,
  disabled,
  onConnect,
}: Readonly<{
  device: DebugDiscoveredDevice;
  disabled: boolean;
  onConnect: (deviceId: string) => void;
}>) {
  const onClick = useCallback(() => onConnect(device.id), [device.id, onConnect]);

  return (
    <Button size="md" appearance="base" disabled={disabled} onClick={onClick}>
      {`${device.name} · ${device.transport}`}
    </Button>
  );
}
