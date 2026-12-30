import React from "react";
import { useTranslation } from "react-i18next";
import { Button, Spot } from "@ledgerhq/lumen-ui-react";
import { ChevronDown, WarningFill } from "@ledgerhq/lumen-ui-react/symbols";
import ExportLogsButton from "~/renderer/components/ExportLogsButton";
import TranslatedError from "~/renderer/components/TranslatedError";
import TriggerAppReady from "~/renderer/components/TriggerAppReady";
import { HardReset } from "./components/HardReset";
import type { CrashScreenViewProps } from "./types";

export function CrashScreenView({
  error,
  withoutAppData,
  errorDetails,
  appVersion,
  canReset,
  showTroubleshooting,
  onOpenTroubleshooting,
  onOpenUserDataDirectory,
  onExportLogs,
  children,
}: CrashScreenViewProps) {
  const { t } = useTranslation();

  return (
    <div
      className="relative flex h-full grow flex-col overflow-y-auto bg-canvas px-24"
      data-testid="render-error"
    >
      <TriggerAppReady />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-full bg-gradient-error" />
      <div className="relative m-auto flex w-full max-w-560 flex-col items-center py-32 text-center">
        <Spot appearance="error" icon={WarningFill} size={72} />
        <h1 className="mt-24 heading-3-semi-bold text-base">
          <TranslatedError error={error} field="title" noLink fallback={t("crash.title")} />
        </h1>
        <div className="mt-12 max-w-480 body-2 text-muted">
          <TranslatedError error={error} field="description" fallback={t("crash.description")} />
        </div>
        {showTroubleshooting && (
          <Button appearance="accent" size="lg" className="mt-32" onClick={onOpenTroubleshooting}>
            {t("crash.troubleshooting")}
          </Button>
        )}
        <div className="mt-16 flex flex-wrap justify-center gap-8">
          <ExportLogsButton
            withoutAppData={withoutAppData}
            renderCustomComponent={exportLogs => (
              <Button
                appearance="no-background"
                size="md"
                data-testid="export-logs-button"
                onClick={() => onExportLogs(exportLogs)}
              >
                {t("crash.logs")}
              </Button>
            )}
          />
          <Button
            appearance="no-background"
            size="md"
            data-testid="view-user-data-button"
            onClick={onOpenUserDataDirectory}
          >
            {t("crash.dataFolder")}
          </Button>
          {canReset && <HardReset />}
        </div>
        <details className="group mt-40 w-full text-start">
          <summary className="flex cursor-pointer list-none items-center justify-center gap-4 body-3-semi-bold text-muted">
            {t("crash.details")}
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
          </summary>
          <pre className="mt-16 max-h-320 cursor-text overflow-auto rounded-md bg-muted p-12 font-mono text-muted select-text body-4">
            {errorDetails}
          </pre>
        </details>
        <p className="mt-16 font-mono text-muted body-4" data-testid="app-version">
          {`Ledger Wallet ${appVersion}`}
        </p>
      </div>
      {children}
    </div>
  );
}
