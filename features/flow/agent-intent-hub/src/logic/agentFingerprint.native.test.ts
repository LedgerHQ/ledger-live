import { agentPublicKeyFingerprint } from "./agentFingerprint";

const GENERATOR_COMPRESSED = "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798";
const GENERATOR_UNCOMPRESSED =
  "0479be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8";

describe("agentPublicKeyFingerprint", () => {
  it("should match the agent-intent-sdk fingerprint of a compressed key", () => {
    expect(
      agentPublicKeyFingerprint(
        "02a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
      ),
    ).toBe("ADKZ auWC jphA fx");
  });

  it("should give the same fingerprint to the compressed and uncompressed forms of a key", () => {
    expect(agentPublicKeyFingerprint(GENERATOR_COMPRESSED)).toBe("sKd7 hizn 93BQ j");
    expect(agentPublicKeyFingerprint(GENERATOR_UNCOMPRESSED)).toBe("sKd7 hizn 93BQ j");
  });

  it.each([
    ["a key of the wrong length", "02a1b2"],
    ["a key with an unknown prefix", `05${GENERATOR_COMPRESSED.slice(2)}`],
    ["an odd number of hex digits", "0"],
  ])("should give no fingerprint for %s", (_, key) => {
    expect(agentPublicKeyFingerprint(key)).toBeUndefined();
  });
});
