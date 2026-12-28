import type { SpeculosAppType } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import { SpeculosUtils, type Entry } from "@e2e-mobile/utils/SpeculosUtils";
import {
  assertBudgetLeft,
  waitForSpeculosWithinBudget,
} from "@e2e-mobile/utils/SpeculosSetupBudget";

import { isObservable, Observable, lastValueFrom } from "rxjs";
import { sanitizeError } from "@ledgerhq/live-e2e-shared/index";

import {
  DeviceManagementKitTransportSpeculos,
  SpeculosHttpTransportOpts,
} from "@ledgerhq/live-dmk-speculos";
import {
  registerTransportModule,
  unregisterAllTransportModules,
} from "@ledgerhq/live-common/hw/index";
import { retry } from "@ledgerhq/live-common/promise";

import logger from "@wdio/logger";

const cliUtilsLogger = logger("CLI Utils");

export type CliCommand = ((
  userdataPath?: string,
  speculosAddress?: string,
) => Observable<unknown> | Promise<unknown> | string) & {
  canUseGeneratedUserdata?: () => boolean;
};

export class CLIUtils {
  static readonly executeCliCommandsOnApp = async (
    commandsByApp: Array<{ app: SpeculosAppType; cmds: CliCommand[] }>,
    entryMap: Record<string, Entry>,
    userdataPath: string,
    deadline: number,
    mainApp?: SpeculosAppType,
  ): Promise<void> => {
    // Execute commands for each app with retry mechanism
    for (const { app, cmds } of commandsByApp) {
      let entry = entryMap[app.name];
      if (!entry) {
        throw new Error(`No entry found for app: ${app.name}`);
      }

      const maxRetries = 3;
      let attempt = 0;
      let lastError: unknown;

      while (attempt < maxRetries) {
        assertBudgetLeft(deadline);
        attempt++;

        try {
          const { speculosPort, deviceId } = entry;

          cliUtilsLogger.info(
            `\n🔄 [${app.name}] Attempt ${attempt}/${maxRetries} - Running ${cmds.length} command(s)`,
          );

          if (SpeculosUtils.isSpeculosRemote()) {
            await waitForSpeculosWithinBudget(entry.deviceId, deadline);
          }
          SpeculosUtils.registerSpeculos(speculosPort);

          for (let i = 0; i < cmds.length; i++) {
            cliUtilsLogger.info(`📝 [${app.name}] Executing command ${i + 1}/${cmds.length}`);
            await CLIUtils.executeCliCommand(cmds[i], userdataPath, deviceId);
          }

          lastError = undefined;
          cliUtilsLogger.info(
            `✅ [${app.name}] All ${cmds.length} command(s) executed successfully on attempt ${attempt}`,
          );
          break;
        } catch (err) {
          lastError = err;

          if (attempt < maxRetries) {
            assertBudgetLeft(deadline);

            // Create fresh instance for next retry attempt
            await SpeculosUtils.deleteSpeculos(entry.deviceId);
            const device = await SpeculosUtils.launchSpeculos(app.name);

            entry = {
              name: app.name,
              speculosPort: device.port,
              deviceId: device.id,
            };
            entryMap[app.name] = entry;
          }
        }
      }

      if (lastError) {
        throw new Error(
          `❌ [${app.name}] Failed to setup account after ${maxRetries} attempts: ${sanitizeError(lastError)}`,
        );
      }

      if (mainApp?.name !== app.name) {
        await SpeculosUtils.deleteSpeculos(entry.deviceId);
      }
    }
  };

  static readonly registerSpeculosTransport = (
    apiPort: string,
    speculosAddress = "http://localhost",
  ) => {
    unregisterAllTransportModules();
    const req: SpeculosHttpTransportOpts = {
      apiPort: apiPort,
      baseURL: speculosAddress,
    };

    registerTransportModule({
      id: "speculos-http",
      open: () => retry(() => DeviceManagementKitTransportSpeculos.open(req)),
      disconnect: () => Promise.resolve(),
    });
  };

  static readonly executeCliCommand = async (
    cmd: CliCommand,
    userdataPath?: string,
    speculosAddress?: string,
  ): Promise<unknown> => {
    const resultOrPromise = await cmd(userdataPath, speculosAddress);

    let result: unknown;
    try {
      if (isObservable(resultOrPromise)) {
        result = await lastValueFrom(resultOrPromise);
      } else {
        result = resultOrPromise;
      }
    } catch (error) {
      cliUtilsLogger.error("[CLI] ❌ Error executing command:", sanitizeError(error));
      throw sanitizeError(error);
    }

    cliUtilsLogger.info("[CLI] 🎉 Final result:", result);
    return result;
  };

  // Execute global commands after all app-specific setup is complete
  // On any failure (after per-command retries), delete and re-setup the main Speculos app
  // and restart the full set of commands from the beginning.
  static readonly executeCliCommands = async (
    cliCommands: CliCommand[],
    userdataPath: string,
    deadline: number,
    speculosApp?: SpeculosAppType,
    entryMap?: Record<string, Entry>,
  ): Promise<void> => {
    const maxRetries = 3;
    let attempt = 0;
    let lastError: unknown;

    while (attempt < maxRetries) {
      assertBudgetLeft(deadline);
      attempt++;
      cliUtilsLogger.info(`\n🔄 [Global CLI] Attempt ${attempt}/${maxRetries}`);
      try {
        for (const cmd of cliCommands) {
          await CLIUtils.executeCliCommand(() => cmd(userdataPath));
        }
        lastError = undefined;
        cliUtilsLogger.info(`✅ [Global CLI] Full run succeeded on attempt ${attempt}`);
        break;
      } catch (err) {
        lastError = err;

        if (attempt < maxRetries) {
          if (speculosApp && entryMap) {
            assertBudgetLeft(deadline);

            const main = entryMap[speculosApp.name];

            await SpeculosUtils.removeSpeculosAndDeregisterKnownSpeculos(main.deviceId);
            const device = await SpeculosUtils.launchSpeculos(speculosApp.name);
            entryMap[speculosApp.name] = {
              name: speculosApp.name,
              speculosPort: device.port,
              deviceId: device.id,
            };
            await SpeculosUtils.setupMainSpeculosApp(speculosApp, entryMap, deadline);
          }

          cliUtilsLogger.warn(
            `[Global CLI] Retrying full command run (attempt ${attempt + 1}/${maxRetries})`,
          );
        }
      }
    }

    if (lastError) {
      throw new Error(
        `❌ [Global CLI] Full run failed after ${maxRetries} attempts (with Speculos re-setup): ${sanitizeError(lastError)}`,
      );
    }
  };
}

export default CLIUtils;
