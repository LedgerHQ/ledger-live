import { webcrypto } from "node:crypto";

export function withNodeWebCrypto(): void {
  const original = Object.getOwnPropertyDescriptor(globalThis.crypto, "subtle");

  beforeEach(() => {
    Object.defineProperty(globalThis.crypto, "subtle", {
      value: webcrypto.subtle,
      configurable: true,
    });
  });

  afterEach(() => {
    if (original) Object.defineProperty(globalThis.crypto, "subtle", original);
    else Reflect.deleteProperty(globalThis.crypto, "subtle");
  });
}
