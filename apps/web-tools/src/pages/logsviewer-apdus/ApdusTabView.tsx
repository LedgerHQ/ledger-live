import React, { type ReactNode } from "react";
import { Banner, Button, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import { ApduGroupRow } from "./ApduGroupRow";
import type { ApdusTabViewModel } from "./useApdusTabViewModel";

export type ApdusTabViewProps = ApdusTabViewModel & {
  selectable?: boolean;
  selectionBar?: ReactNode;
};

function RawApdus({ rawText, rawHref }: Pick<ApdusTabViewModel, "rawText" | "rawHref">) {
  return (
    <>
      <Button asChild appearance="gray" size="sm" className="self-start">
        <a download="apdus" href={rawHref}>
          Download apdus
        </a>
      </Button>
      <pre className="max-h-[60vh] overflow-auto rounded-lg border border-base bg-muted p-16 body-4 font-mono text-base">
        <code>{rawText}</code>
      </pre>
    </>
  );
}

function RegistryFooter({
  sourcesSummary,
  sources,
  unresolved,
  unresolvedSummary,
}: Pick<ApdusTabViewModel, "sourcesSummary" | "sources" | "unresolved" | "unresolvedSummary">) {
  return (
    <footer className="flex flex-col gap-4">
      <details className="body-4 text-muted">
        <summary>{sourcesSummary}</summary>
        <ul className="flex flex-col gap-2 pt-4 font-mono">
          {sources.map(source => (
            <li key={source}>{source}</li>
          ))}
        </ul>
      </details>
      {unresolved.length ? (
        <details className="body-4 text-muted">
          <summary>{unresolvedSummary}</summary>
          <ul className="flex flex-col gap-2 pt-4 font-mono">
            {unresolved.map(diagnostic => (
              <li key={diagnostic}>{diagnostic}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </footer>
  );
}

export function ApdusTabView(props: ApdusTabViewProps) {
  const {
    mode,
    onModeChange,
    rows,
    onToggleRow,
    summary,
    notices,
    translatedHref,
    apdusFileHref,
    inspectorTheme,
    deviceSummary,
    selectedGroupIds,
    onToggleSelected,
    selectable = false,
    selectionBar,
  } = props;
  const translated = mode === "translated";

  return (
    <div className="flex flex-col gap-12">
      {deviceSummary === undefined ? null : (
        <p className="body-2 text-base" data-testid="apdu-device">
          {deviceSummary}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-12">
        <SegmentedControl
          selectedValue={mode}
          onSelectedChange={onModeChange}
          tabLayout="fit"
          aria-label="APDU view"
        >
          <SegmentedControlButton value="translated">Translated</SegmentedControlButton>
          <SegmentedControlButton value="raw">Raw</SegmentedControlButton>
        </SegmentedControl>
        {translated ? (
          <>
            <Button asChild appearance="gray" size="sm">
              <a download="apdus-translated.txt" href={translatedHref}>
                Download translated
              </a>
            </Button>
            <Button asChild appearance="gray" size="sm">
              <a download="exchanges.apdus" href={apdusFileHref}>
                Download .apdus
              </a>
            </Button>
            <span className="body-3 text-muted">{summary}</span>
          </>
        ) : null}
      </div>

      {translated
        ? notices.map(notice => <Banner key={notice} appearance="info" title={notice} />)
        : null}
      {selectionBar === undefined ? null : (
        <section
          aria-label="APDU selection"
          hidden={!translated}
          className="flex flex-wrap items-center gap-8 rounded-lg border border-muted-subtle bg-muted p-8"
        >
          {selectionBar}
        </section>
      )}
      {translated ? (
        <>
          {rows.length ? (
            <ol className="flex max-h-560 flex-col gap-4 overflow-auto">
              {rows.map(row => (
                <ApduGroupRow
                  key={row.id}
                  row={row}
                  inspectorTheme={inspectorTheme}
                  onToggle={onToggleRow}
                  selected={selectedGroupIds.has(row.id)}
                  onToggleSelected={selectable ? onToggleSelected : undefined}
                />
              ))}
            </ol>
          ) : (
            <p className="body-3 text-muted">No complete APDU exchange in these logs.</p>
          )}
          <RegistryFooter {...props} />
        </>
      ) : (
        <RawApdus {...props} />
      )}
    </div>
  );
}
