import { digest, type CryptoDigestAlgorithm } from "expo-crypto";

// Hermes has no crypto.subtle, and Solana Kit derives token and stake addresses with its SHA-256 digest.
if (typeof globalThis.crypto.subtle?.digest !== "function") {
  const subtleDigest = (algorithm: AlgorithmIdentifier, data: BufferSource): Promise<ArrayBuffer> =>
    digest(
      (typeof algorithm === "string" ? algorithm : algorithm.name) as CryptoDigestAlgorithm,
      data,
    );

  Object.defineProperty(globalThis.crypto, "subtle", {
    value: { ...globalThis.crypto.subtle, digest: subtleDigest },
    configurable: true,
  });
}
