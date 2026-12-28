import { readExperimentalFlags } from "../../experimentalStorage";

const toInteger = (value: unknown): number | undefined => {
  const parsed = typeof value === "string" ? Number.parseInt(value, 10) : value;
  return typeof parsed === "number" && Number.isInteger(parsed) ? parsed : undefined;
};

export const getKeychainObservableRange = (): number | undefined =>
  toInteger(process.env.KEYCHAIN_OBSERVABLE_RANGE) ??
  toInteger(readExperimentalFlags().KEYCHAIN_OBSERVABLE_RANGE);
