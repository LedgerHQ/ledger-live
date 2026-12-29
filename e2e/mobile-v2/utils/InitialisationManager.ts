import type { SpeculosAppType } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import type { PartialFeatures } from "@shared/feature-flags";
import { addAttachment } from "@wdio/allure-reporter";
import logger from "@wdio/logger";
import { rmSync } from "node:fs";
import { loadConfig, setFeatureFlags } from "@e2e-mobile/bridge/server";
import { CLIUtils, type CliCommand } from "@e2e-mobile/utils/CLIUtils";
import { captureBridgeEnvironment } from "@e2e-mobile/utils/EnvironmentFile";
import { SpeculosUtils } from "@e2e-mobile/utils/SpeculosUtils";
import { setupDeadline } from "@e2e-mobile/utils/SpeculosSetupBudget";
import { getMergedFeatureFlags } from "@e2e-mobile/utils/featureFlags";
import { writeTempUserdata, type UserdataOptions } from "@e2e-mobile/utils/userdata";

const initManagerLogger = logger("Initialisation Manager");

export type InitOptions = UserdataOptions & {
  speculosApp?: SpeculosAppType;
  cliCommands?: CliCommand[];
  cliCommandsOnApp?: {
    app: SpeculosAppType;
    cmd: CliCommand;
  }[];
  testedCurrencies?: string[];
  featureFlags?: PartialFeatures;
  /** Skips Speculos when the generated userdata covers every setup command. */
  speculosForSetupOnly?: boolean;
};

const canUseGeneratedUserdata = (cmd: CliCommand) => cmd.canUseGeneratedUserdata?.() ?? false;

export class InitializationManager {
  static async initialize(options: InitOptions): Promise<void> {
    const { userdata, appState, settings } = options;
    const userDataPathSpeculos = writeTempUserdata({ userdata, appState, settings });
    try {
      const deadline = setupDeadline();
      const {
        speculosApp,
        cliCommands = [],
        cliCommandsOnApp = [],
        featureFlags,
        speculosForSetupOnly,
      } = options;

      const runLevelFlags = getMergedFeatureFlags();
      const mergedFeatureFlags = getMergedFeatureFlags(featureFlags);
      await addAttachment(
        "Feature Flags",
        JSON.stringify(mergedFeatureFlags, null, 2),
        "application/json",
      );

      const commandsWithoutDevice = cliCommandsOnApp.filter(({ cmd }) =>
        canUseGeneratedUserdata(cmd),
      );
      const commandsWithDevice = cliCommandsOnApp.filter(
        command => !commandsWithoutDevice.includes(command),
      );
      for (const { cmd } of commandsWithoutDevice) {
        await CLIUtils.executeCliCommand(cmd, userDataPathSpeculos);
      }

      const skipSpeculos =
        !!speculosForSetupOnly &&
        commandsWithDevice.length === 0 &&
        cliCommands.length > 0 &&
        cliCommands.every(canUseGeneratedUserdata);
      const mainApp = skipSpeculos ? undefined : speculosApp;
      if (skipSpeculos) {
        initManagerLogger.info("Generated userdata covers the setup, no Speculos launched");
      }

      // Group commands by app name
      const commandsByAppMap = new Map<string, { app: SpeculosAppType; cmds: CliCommand[] }>();
      for (const { app, cmd } of commandsWithDevice) {
        const existing = commandsByAppMap.get(app.name);
        if (existing) {
          existing.cmds.push(cmd);
        } else {
          commandsByAppMap.set(app.name, { app, cmds: [cmd] });
        }
      }
      const commandsByApp = Array.from(commandsByAppMap.values());

      // Setup all required Speculos devices in parallel
      const appsToLaunch = [
        ...new Map(
          commandsByApp
            .map(x => x.app)
            .concat(mainApp ? [mainApp] : [])
            .map(app => [app.name, app]),
        ).values(),
      ];
      const speculosDevices = await SpeculosUtils.launchSpeculosDevices(appsToLaunch);

      // Execute app-specific commands with retry logic
      await CLIUtils.executeCliCommandsOnApp(
        commandsByApp,
        speculosDevices,
        userDataPathSpeculos,
        deadline,
        mainApp,
      );

      // Setup main Speculos app if specified
      if (mainApp) {
        await SpeculosUtils.setupMainSpeculosApp(mainApp, speculosDevices, deadline);
        const mainEntry = speculosDevices[mainApp.name];
        initManagerLogger.info(
          `✅ Main Speculos app [${mainApp.name}] setup complete. Port: ${mainEntry.speculosPort}, Device: ${mainEntry.deviceId}`,
        );
      }

      // Execute global commands with internal full-run retry and Speculos re-initialization
      await CLIUtils.executeCliCommands(
        cliCommands,
        userDataPathSpeculos,
        deadline,
        mainApp,
        speculosDevices,
      );

      // Finalize setup only after successful global CLI run
      await loadConfig(userDataPathSpeculos, true);

      const customData = driver.capabilities["custom:data"];
      if (customData?.captureBridgeEnv) {
        // Capture run-level FF.* / ENV.* before applying spec-level overrides so
        // environment.properties reflects app + Firebase + run-level flags only.
        await setFeatureFlags(runLevelFlags);
        customData.captureBridgeEnv = false;
        await captureBridgeEnvironment();
        if (featureFlags && Object.keys(featureFlags).length > 0) {
          await setFeatureFlags(mergedFeatureFlags);
        }
      } else {
        await setFeatureFlags(mergedFeatureFlags);
      }
    } finally {
      rmSync(userDataPathSpeculos, { force: true });
    }
  }
}
