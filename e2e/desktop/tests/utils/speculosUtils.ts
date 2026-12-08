import { setEnv } from "@shared/env";
import {
  startSpeculos,
  specs,
  stopSpeculos,
  type SpeculosDevice,
  getSpeculosAddress,
  describeSpeculosApps,
} from "@ledgerhq/live-e2e-shared/speculos";
import invariant from "invariant";
import * as allure from "allure-js-commons";
import { waitForSpeculosReady } from "@ledgerhq/live-e2e-shared/speculosCI";
import { sanitizeError } from "@ledgerhq/live-e2e-shared/index";
import { CLI } from "tests/utils/cliUtils";
import { unregisterTransportModule } from "@ledgerhq/live-common/hw/index";

type LaunchSpeculosOptions = {
  appName: string;
  testTitle?: string;
  previousDevice?: SpeculosDevice;
};

export async function launchSpeculos(options: LaunchSpeculosOptions): Promise<SpeculosDevice> {
  const { appName, previousDevice } = options;
  const testTitle = options.testTitle?.replaceAll(" ", "_");

  if (previousDevice) {
    await cleanSpeculos(previousDevice);
  }
  const device = await startSpeculos(
    testTitle ?? "cli_speculos",
    specs[appName.replace(/ /g, "_")],
    {
      suite: "desktop-e2e",
      apiPort: previousDevice?.port,
    },
  );

  invariant(device, "[E2E Setup] Speculos not started");

  if (process.env.REMOTE_SPECULOS === "true") {
    try {
      await waitForSpeculosReady(device.id);
    } catch (error) {
      // The caller never gets this device, so nothing else would free its Speculinho slot.
      await cleanSpeculos(device);
      throw error;
    }
    console.warn(
      `[E2E Setup] Remote Speculos ready - SPECULOS_ADDRESS: ${process.env.SPECULOS_ADDRESS}`,
    );
  }

  setEnv("SPECULOS_API_PORT", device.port);
  process.env.SPECULOS_API_PORT = device.port.toString();
  CLI.registerSpeculosTransport({
    deviceId: device.id,
    apiPort: device.port.toString(),
    speculosAddress: getSpeculosAddress(),
  });

  await allure.description("SPECULOS\n" + describeSpeculosApps(device));

  console.warn(
    `Speculos ${device.id} ${appName} started on port ${device.port}, address: ${process.env.SPECULOS_ADDRESS || "http://localhost"}`,
  );
  return device;
}

/** Resolves to whether the release was confirmed. */
export async function cleanSpeculos(speculos: SpeculosDevice): Promise<boolean> {
  const released = await stopSpeculos(speculos.id);
  unregisterTransportModule("speculos-http-" + speculos.id);
  return released;
}

type RestoreProcessEnvOptions = {
  name: string;
  value: string | undefined;
};

function restoreProcessEnv(options: RestoreProcessEnvOptions) {
  const { name, value } = options;
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

/**
 * Runs `work` on a Speculos of its own, then puts the caller's device back.
 *
 * A remote device is identified by its URL and protected by its own token, not by its port, so
 * SPECULOS_ADDRESS and SPECULOS_SESSION_TOKEN are restored along with the port.
 */
export async function withTemporarySpeculos<T>(
  appName: string,
  work: () => Promise<T>,
): Promise<T> {
  const previousPort = process.env.SPECULOS_API_PORT;
  const previousAddress = process.env.SPECULOS_ADDRESS;
  const previousSessionToken = process.env.SPECULOS_SESSION_TOKEN;
  const speculos = await launchSpeculos({ appName });
  try {
    return await work();
  } finally {
    // A failed release must neither skip the restore nor replace the error `work` threw.
    await cleanSpeculos(speculos).catch(error =>
      console.warn(`Could not release temporary Speculos ${speculos.id}: ${sanitizeError(error)}`),
    );
    restoreProcessEnv({ name: "SPECULOS_ADDRESS", value: previousAddress });
    restoreProcessEnv({ name: "SPECULOS_SESSION_TOKEN", value: previousSessionToken });
    restoreProcessEnv({ name: "SPECULOS_API_PORT", value: previousPort });
    setEnv("SPECULOS_API_PORT", Number(previousPort) || 0);
  }
}
