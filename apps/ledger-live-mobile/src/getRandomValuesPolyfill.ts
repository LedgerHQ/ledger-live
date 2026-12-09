import { CryptoDigestAlgorithm, digest, getRandomValues } from "expo-crypto";

if (typeof globalThis.crypto !== "object") {
  globalThis.crypto = {} as Crypto;
}

if (typeof globalThis.crypto.getRandomValues !== "function") {
  globalThis.crypto.getRandomValues = getRandomValues as Crypto["getRandomValues"];
}

if (typeof globalThis.crypto.subtle !== "object") {
  Object.defineProperty(globalThis.crypto, "subtle", { value: {}, configurable: true });
}

if (typeof globalThis.crypto.subtle.digest !== "function") {
  globalThis.crypto.subtle.digest = (algorithm, data) => {
    const name = typeof algorithm === "string" ? algorithm : algorithm.name;
    if (name !== CryptoDigestAlgorithm.SHA256) {
      return Promise.reject(new Error(`Unsupported digest algorithm: ${name}`));
    }
    return digest(CryptoDigestAlgorithm.SHA256, data);
  };
}
