const DEVICE_PROVIDERS = ["local", "aws"] as const;

type DeviceProvider = (typeof DEVICE_PROVIDERS)[number];

function getDeviceProvider(): DeviceProvider {
  const requested = process.env.E2E_DEVICE_PROVIDER || "local";
  const provider = DEVICE_PROVIDERS.find(name => name === requested);
  if (!provider) {
    throw new Error(
      `E2E_DEVICE_PROVIDER must be one of ${DEVICE_PROVIDERS.join(", ")}, got: ${requested}`,
    );
  }
  return provider;
}

export const isAwsDevice = getDeviceProvider() === "aws";
