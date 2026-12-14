import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { celoCoinConfig, createMockContext } from "../../fixtures/config";
import resolver from "../../signer/hw-getAddress";
import type { CeloSigner } from "../../signer/signer";

describe("hw-getAddress resolver", () => {
  it("passes the coin config's chain id to the signer, not the currency's stale chain id", async () => {
    // A deliberately non-default chain id: the celo default is 42220, so getting this value back
    // proves the resolver reads the coin config and not the currency model.
    const configuredChainId = 1;
    const context = createMockContext(() => ({ ...celoCoinConfig, chainId: configuredChainId }));

    const getAddress = jest.fn().mockResolvedValue({
      address: "0x0000000000000000000000000000000000000001",
      publicKey: "04ab",
    });
    const signer = { getAddress } as unknown as CeloSigner;
    const signerContext = (_deviceId: string, fn: (s: CeloSigner) => Promise<unknown>) =>
      fn(signer);

    const getAddressFn = resolver(signerContext as never, context);
    await getAddressFn("deviceId", {
      path: "44'/60'/0'/0'/0'",
      verify: false,
      currency: getCryptoCurrencyById("celo"),
    } as never);

    expect(getAddress).toHaveBeenCalledWith(
      "44'/60'/0'/0'/0'",
      false,
      false,
      configuredChainId.toString(),
    );
  });
});
