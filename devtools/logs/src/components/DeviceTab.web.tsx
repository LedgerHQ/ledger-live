import { Tag } from "@ledgerhq/lumen-ui-react";
import type { LogsAnalysis } from "../model/analyzeLogs";
import { Section } from "./Section";

export function DeviceTab({ analysis }: Readonly<{ analysis: LogsAnalysis }>) {
  const { userAgent, device, installedApps, experimentalEnvs } = analysis;
  return (
    <div className="flex flex-col gap-16">
      {userAgent ? (
        <Section title="User agent">
          <p className="font-mono body-3 text-muted break-all">{userAgent}</p>
        </Section>
      ) : null}

      {device ? (
        <Section title="Device">
          <p className="body-2 text-base">
            Last connected: <span>{device.model}</span>
            {device.version ? <span className="text-muted"> · {device.version}</span> : null}
          </p>
          {device.knownModels.length > 0 ? (
            <div className="flex flex-wrap gap-8">
              {device.knownModels.map(model => (
                <Tag key={model} appearance="gray" size="sm" label={model} />
              ))}
            </div>
          ) : null}
        </Section>
      ) : null}

      {installedApps.length > 0 ? (
        <Section title={`Installed apps (${installedApps.length})`}>
          <p className="body-4 text-muted">
            Apps may report &quot;latest version&quot; even when outdated if the firmware itself is
            outdated.
          </p>
          <ul className="flex flex-col gap-4">
            {installedApps.map(app => (
              <li key={app.name} className="flex items-center gap-8 body-3">
                <span className="font-mono text-base">{app.name}</span>
                <span className="text-muted">{app.version}</span>
                <Tag
                  size="sm"
                  appearance={app.isUpToDate ? "success" : "warning"}
                  label={app.isUpToDate ? "latest" : `${app.availableVersion} available`}
                />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {experimentalEnvs.length > 0 ? (
        <Section title={`Experimental envs (${experimentalEnvs.length})`}>
          <ul className="flex flex-col gap-4 font-mono body-4">
            {experimentalEnvs.map(({ key, value }) => (
              <li key={key}>
                <span className="text-base">{key}</span>
                <span className="text-muted">: {value}</span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  );
}
