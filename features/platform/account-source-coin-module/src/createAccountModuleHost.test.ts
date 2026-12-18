import { AccountDataNotServedError } from "@domain/api-account-data";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import { AccountDescriptorSchema } from "@domain/entity-account-descriptor";
import { createMemoryAccountStores } from "@features/platform-coin-modules";
import type { SingleAddressCoinModule } from "@ledgerhq/account-module-single-address";
import {
  createAccountModuleHost,
  type AccountModuleHostPorts,
  type SingleAddressFamily,
} from "./createAccountModuleHost";

const ADDRESS = "0x1111111111111111111111111111111111111111";

const descriptor = AccountDescriptorSchema.parse({
  purpose: "account",
  version: "2",
  type: "address",
  network: "ethereum",
  key: ADDRESS,
  path: "m/44h/60h/0h/0/0",
});

function portsWith(overrides: Partial<AccountModuleHostPorts> = {}): AccountModuleHostPorts {
  return {
    servesSingleAddress: currencyId => currencyId === "ethereum",
    loadSingleAddressFamily: async () => undefined,
    loadsUtxoCoinModule: currencyId => currencyId === "bitcoin",
    loadUtxoCoinModule: async () => undefined,
    a4Of: () => undefined,
    contextOf: () => ({ config: async () => ({}) }) as never,
    derivationOf: () => ({ derivationMode: "", index: 0 }),
    addressOf: async (_currencyId, key) => key,
    keyIsReceiveAddress: () => true,
    withReceiveMemo: (_currencyId, receive) => receive,
    receiveFromDescriptor: () => undefined,
    operationsPageSizeOf: () => 50,
    usesMockData: () => false,
    ...overrides,
  };
}

const family = (coinModule: Partial<SingleAddressCoinModule>): SingleAddressFamily => ({
  coinModule: coinModule as SingleAddressCoinModule,
  rawCoinModule: coinModule,
});

describe("createAccountModuleHost", () => {
  it("serves no currency while the wallet runs on mock data", () => {
    const host = createAccountModuleHost({ ports: portsWith({ usesMockData: () => true }) });

    expect(host.isCurrencySupported("ethereum")).toBe(false);
  });

  it("leaves a UTXO currency to the next source when no coin module loads", async () => {
    const host = createAccountModuleHost({ ports: portsWith() });

    await expect(host.getAccountModule("bitcoin")).rejects.toBeInstanceOf(
      AccountDataNotServedError,
    );
  });

  it("serves no single-address currency whose family has no coin module", async () => {
    const host = createAccountModuleHost({ ports: portsWith() });

    expect(await host.getAccountModule("ethereum")).toBeUndefined();
  });

  it("reads the balance only of a coin module that implements it", async () => {
    const host = createAccountModuleHost({
      ports: portsWith({
        loadSingleAddressFamily: async () => family({ getBalance: async () => [] }),
      }),
    });

    expect((await host.getAccountModule("ethereum"))?.servesBalance).toBe(true);
  });

  it("asks for the family signer only when the app gives none", async () => {
    const loadSingleAddressFamily = jest.fn(async () => family({}));
    const signTransaction = jest.fn();
    const host = createAccountModuleHost({
      ports: portsWith({ loadSingleAddressFamily }),
      signerOf: () => signTransaction,
    });

    const binding = await host.getAccountModule("ethereum");

    expect(loadSingleAddressFamily).toHaveBeenCalledWith("ethereum", { familySigner: false });
    expect(binding?.signTransaction).toBe(signTransaction);
  });

  it("binds each account to the stores it is given", async () => {
    const storesOf = createMemoryAccountStores();
    const host = createAccountModuleHost({
      ports: portsWith({ loadSingleAddressFamily: async () => family({}) }),
      storesOf,
    });

    const accountUUID = computeAccountUUID(descriptor);

    const binding = await host.getAccountModule("ethereum");
    const data = await binding?.accountDataOf(accountUUID, descriptor);

    expect(data?.state).toBe(storesOf(accountUUID).state);
    expect(data?.descriptor.key).toBe(ADDRESS);
  });

  it("lists the operations of an address-based account only when asked to", () => {
    const off = createAccountModuleHost({ ports: portsWith() });
    const on = createAccountModuleHost({ ports: portsWith(), servesOperations: true });

    expect(off.servesOperations?.(descriptor)).toBe(false);
    expect(on.servesOperations?.(descriptor)).toBe(true);
  });
});
