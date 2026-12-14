import { CryptoDigestAlgorithm, digest } from "expo-crypto";

const SUPPORTED_ALGORITHMS: Record<string, CryptoDigestAlgorithm> = {
  "SHA-1": CryptoDigestAlgorithm.SHA1,
  "SHA-256": CryptoDigestAlgorithm.SHA256,
  "SHA-384": CryptoDigestAlgorithm.SHA384,
  "SHA-512": CryptoDigestAlgorithm.SHA512,
};

function subtleDigest(algorithm: AlgorithmIdentifier, data: BufferSource): Promise<ArrayBuffer> {
  const name = typeof algorithm === "string" ? algorithm : algorithm.name;
  const expoAlgorithm = SUPPORTED_ALGORITHMS[name.toUpperCase()];
  if (expoAlgorithm === undefined) {
    return Promise.reject(new Error(`subtle.digest does not support ${name}`));
  }
  return digest(expoAlgorithm, data);
}

if (typeof globalThis.crypto !== "object") {
  globalThis.crypto = {} as Crypto;
}

if (typeof globalThis.crypto.subtle !== "object") {
  Object.defineProperty(globalThis.crypto, "subtle", {
    value: {},
    configurable: true,
    writable: true,
  });
}

if (typeof globalThis.crypto.subtle.digest !== "function") {
  globalThis.crypto.subtle.digest = subtleDigest;
}
