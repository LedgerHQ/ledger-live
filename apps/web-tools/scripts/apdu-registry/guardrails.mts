import type { ApduRegistry } from "../../src/pages/logsviewer-apdus/types.ts";
import { kitLayer } from "./assemble.mts";
import { DMK_PACKAGE } from "./extractKits.mts";
import type { KitExtraction } from "./extractKits.mts";
import type { LegacyExtraction } from "./extractLegacy.mts";
import { LEGACY_APPS_FILE, LEGACY_PACKAGES_DIR } from "./legacyApps.mts";
import type { Finding, FindingCode, LegacyOrigin, VirtualPackage } from "./types.mts";

const REGRESSION_RATIO = 0.9;

export const STRUCTURAL_ERRORS: ReadonlySet<FindingCode> = new Set<FindingCode>([
  "dmk-log-format",
  "no-source-maps",
  "missing-sources-content",
  "kit-without-commands",
  "commands-regression",
  "legacy-regression",
  "dashboard-names-missing",
  "generic-status-unavailable",
  "sentinel-missing",
]);

export type GuardrailInput = {
  kitPackages: readonly VirtualPackage[];
  kits: KitExtraction;
  legacy: LegacyExtraction;
  legacyOrigins: readonly LegacyOrigin[];
  staleMappings: readonly string[];
  registry: ApduRegistry;
  generic: Record<string, string> | undefined;
};

export type GuardrailStats = {
  commands: number;
  commandsWithPairs: number;
  legacySites: number;
  legacyResolved: number;
};

const REGISTRY_ORIGIN = "apdu-registry";

const SENTINELS: readonly { label: string; present: (registry: ApduRegistry) => boolean }[] = [
  {
    label: `common.b001 from ${DMK_PACKAGE}`,
    present: registry => (registry.common.b001 ?? []).some(entry => entry.origin === DMK_PACKAGE),
  },
  {
    label: `dashboard.e0d8 from ${DMK_PACKAGE}`,
    present: registry =>
      (registry.dashboard.e0d8 ?? []).some(entry => entry.origin === DMK_PACKAGE),
  },
  {
    label: 'statusMessages.global["5515"]',
    present: registry => registry.statusMessages.global["5515"] !== undefined,
  },
];

function finding(
  code: FindingCode,
  origin: string,
  file: string,
  message: string,
  line = 0,
): Finding {
  return {
    level: STRUCTURAL_ERRORS.has(code) ? "error" : "warning",
    code,
    origin,
    file,
    line,
    message,
  };
}

export function computeStats(
  input: Pick<GuardrailInput, "kits" | "legacy" | "legacyOrigins">,
): GuardrailStats {
  const named = input.kits.commands.filter(command => !command.stub);
  const mapped = new Set(
    [...input.legacyOrigins, ...input.legacy.extraOrigins]
      .filter(origin => origin.apps !== undefined)
      .map(origin => origin.origin),
  );
  const counts = Object.entries(input.legacy.siteCounts)
    .filter(([origin]) => mapped.has(origin))
    .map(([, count]) => count);
  return {
    commands: named.length,
    commandsWithPairs: named.filter(command => command.pairs.length > 0).length,
    legacySites: counts.reduce((total, count) => total + count.sites, 0),
    legacyResolved: counts.reduce((total, count) => total + count.resolved, 0),
  };
}

export function checkGuardrails(input: GuardrailInput): Finding[] {
  const { kitPackages, kits, legacy, legacyOrigins, staleMappings, registry, generic } = input;
  const findings: Finding[] = [];

  for (const pkg of kitPackages) {
    if (pkg.mapCount === pkg.emptyMaps) {
      findings.push(
        finding(
          "no-source-maps",
          pkg.name,
          pkg.name,
          `${pkg.name} ships no source map with sources`,
        ),
      );
    }
    if (pkg.missingContent.length > 0) {
      findings.push(
        finding(
          "missing-sources-content",
          pkg.name,
          pkg.name,
          `${pkg.name} source maps lack sourcesContent for ${pkg.missingContent.join(", ")}`,
        ),
      );
    }
    const commands = kits.commands.filter(command => command.origin === pkg.name);
    if (!commands.some(command => command.pairs.length > 0)) {
      findings.push(
        finding(
          "kit-without-commands",
          pkg.name,
          pkg.name,
          `${pkg.name} has no command with a CLA/INS`,
        ),
      );
    }
    const apps = kits.appNames.get(pkg.name) ?? [];
    if (kitLayer(pkg.name, apps) === "cross-app") {
      findings.push(
        finding(
          "kit-without-app-name",
          pkg.name,
          pkg.name,
          `${pkg.name} declares no APP_NAME: its commands are listed as cross-app`,
        ),
      );
    }
  }

  for (const command of kits.commands.filter(candidate => candidate.stub)) {
    findings.push(
      finding(
        "stub-command",
        command.origin,
        command.file,
        `${command.name} builds no APDU header`,
        command.line,
      ),
    );
  }

  const hwOrigins = [...legacyOrigins, ...legacy.extraOrigins].filter(
    candidate => candidate.hwPackage,
  );
  for (const origin of hwOrigins) {
    if (origin.apps === undefined) {
      findings.push(
        finding(
          "unmapped-hw-package",
          origin.origin,
          LEGACY_APPS_FILE,
          `${origin.origin} is not mapped to a device app: add "${origin.origin}": ["<device app name>"], to HW_APP_DEVICE_APPS; its commands are listed as cross-app until then`,
        ),
      );
    } else if (registry.sources.find(source => source.origin === origin.origin)?.commands === 0) {
      findings.push(
        finding(
          "hw-package-without-sends",
          origin.origin,
          origin.installed?.name ?? `${LEGACY_PACKAGES_DIR}/${origin.origin}`,
          `${origin.origin} has no resolvable transport.send or sendApdu call`,
        ),
      );
    }
  }

  for (const stale of staleMappings) {
    findings.push(
      finding(
        "stale-hw-mapping",
        stale,
        LEGACY_APPS_FILE,
        `${stale} is listed in apps/web-tools/scripts/apdu-registry/legacyApps.mts but does not exist: remove it`,
      ),
    );
  }

  const stats = computeStats(input);
  if (stats.commandsWithPairs < REGRESSION_RATIO * stats.commands) {
    findings.push(
      finding(
        "commands-regression",
        REGISTRY_ORIGIN,
        "",
        `only ${stats.commandsWithPairs} of ${stats.commands} kit commands have a CLA/INS`,
      ),
    );
  }
  if (stats.legacyResolved < REGRESSION_RATIO * stats.legacySites) {
    findings.push(
      finding(
        "legacy-regression",
        REGISTRY_ORIGIN,
        "",
        `only ${stats.legacyResolved} of ${stats.legacySites} legacy send sites resolve to a CLA/INS`,
      ),
    );
  }

  if (kits.missingLogAnchors.length > 0) {
    findings.push(
      finding(
        "dmk-log-format",
        DMK_PACKAGE,
        "apps/web-tools/scripts/apdu-registry/dmkLogFormat.mts",
        `the installed DMK no longer logs ${kits.missingLogAnchors.map(anchor => JSON.stringify(anchor)).join(", ")}`,
      ),
    );
  }
  if (kits.dashboardNames.length === 0) {
    findings.push(
      finding(
        "dashboard-names-missing",
        DMK_PACKAGE,
        DMK_PACKAGE,
        "isDashboardName gave no dashboard name",
      ),
    );
  }
  if (generic?.["6985"] === undefined) {
    findings.push(
      finding(
        "generic-status-unavailable",
        "@ledgerhq/hw-transport",
        "@ledgerhq/hw-transport",
        "the generic status words of @ledgerhq/hw-transport/errors could not be read",
      ),
    );
  }
  for (const sentinel of SENTINELS) {
    if (!sentinel.present(registry)) {
      findings.push(
        finding("sentinel-missing", REGISTRY_ORIGIN, "", `${sentinel.label} is missing`),
      );
    }
  }
  return findings;
}
