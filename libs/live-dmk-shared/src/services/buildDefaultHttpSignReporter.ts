import { noopLoggerFactory } from "@ledgerhq/device-management-kit";
import {
  type ContextModuleChainID,
  type SignReporter,
  DEFAULT_CONFIG,
  DefaultSignReporter,
  HttpSignReporterDatasource,
} from "@ledgerhq/context-module";

export function buildDefaultHttpSignReporter(
  originToken: string,
  chain: ContextModuleChainID,
  appSource = "ledger-wallet",
): SignReporter {
  return new DefaultSignReporter(
    new HttpSignReporterDatasource(
      {
        ...DEFAULT_CONFIG,
        appSource,
        originToken,
        loggerFactory: noopLoggerFactory,
        chain,
      },
      noopLoggerFactory,
    ),
  );
}
