import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { TezosCurves } from "@ledgerhq/hw-app-tezos";
import type { DerivationMode } from "@ledgerhq/types-live";
import getAddress from "./getAddress";
import type { TezosSigner } from "./types";

const tezos = getCryptoCurrencyById("tezos");

function setup() {
  const signerGetAddress = jest.fn().mockResolvedValue({ address: "tz1", publicKey: "00" });
  const signer: TezosSigner = { getAddress: signerGetAddress, signOperation: jest.fn() };
  const resolver = getAddress((_deviceId, fn) => fn(signer));
  return { resolver, signerGetAddress };
}

const receivePaths: { derivationMode: DerivationMode; path: string }[] = [
  { derivationMode: "tezbox", path: "44'/1729'/2'/0'" },
  { derivationMode: "tezosbip44h", path: "44'/1729'/2'/0'/0'" },
  { derivationMode: "tezosSecp256k1", path: "44'/1729'/2'" },
  { derivationMode: "galleonL", path: "44'/1729'/0'/0'/2'" },
  { derivationMode: "tezboxL", path: "44'/1729'/0'/2'" },
];

describe("tezos getAddress resolver", () => {
  it.each(receivePaths)(
    "asks the device for the same curve on $path with or without the $derivationMode mode",
    async ({ derivationMode, path }) => {
      const { resolver, signerGetAddress } = setup();

      await resolver("device", { currency: tezos, path, verify: true, derivationMode });
      await resolver("device", { currency: tezos, path, verify: true });

      const [withMode, withoutMode] = signerGetAddress.mock.calls;
      expect(withoutMode).toEqual(withMode);
    },
  );

  it("asks the device for secp256k1 on a tz2 path without a mode", async () => {
    const { resolver, signerGetAddress } = setup();

    await resolver("device", { currency: tezos, path: "44'/1729'/2'", verify: false });

    expect(signerGetAddress).toHaveBeenCalledWith("44'/1729'/2'", {
      verify: false,
      curve: TezosCurves.SECP256K1,
    });
  });
});
