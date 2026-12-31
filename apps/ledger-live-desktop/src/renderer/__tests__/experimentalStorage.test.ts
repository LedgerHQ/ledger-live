import { getLocalStorageEnvs } from "../experimental";
import { experimentalFlagsKey, readExperimentalFlags } from "../experimentalStorage";

const save = (value: unknown) =>
  window.localStorage.setItem(experimentalFlagsKey, JSON.stringify(value));

describe("experimental flags storage", () => {
  beforeEach(() => window.localStorage.clear());

  it("reads nothing when no flag is saved", () => {
    expect(readExperimentalFlags()).toEqual({});
  });

  it("reads the saved flags", () => {
    save({ KEYCHAIN_OBSERVABLE_RANGE: 30, UNKNOWN_FLAG: true });

    expect(readExperimentalFlags()).toEqual({ KEYCHAIN_OBSERVABLE_RANGE: 30, UNKNOWN_FLAG: true });
  });

  it.each([null, 30, "flags"])("reads nothing when the saved value is %p", value => {
    save(value);

    expect(readExperimentalFlags()).toEqual({});
  });

  it("keeps only the known experimental features", () => {
    save({ KEYCHAIN_OBSERVABLE_RANGE: 30, UNKNOWN_FLAG: true });

    expect(getLocalStorageEnvs()).toEqual({ KEYCHAIN_OBSERVABLE_RANGE: 30 });
  });
});
