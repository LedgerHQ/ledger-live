import filecoinResolver from "@ledgerhq/coin-filecoin/signer/index";
import { combine } from "@ledgerhq/coin-filecoin/logic/transaction/combine";
import filecoinSigner, { createSigner } from "./signer";
import { createSigner as createDeviceSigner } from "./setup";
import { getSigner } from "../../bridge/generic-coin-framework/signer";
import { coinModuleLoaders } from "../../coin-modules/loaders";
import { registerCoinModules, resetCoinModulesForTests } from "../../coin-modules/registry";

const mockGetAddressAndPubKey = jest.fn();
const mockShowAddressAndPubKey = jest.fn();
const mockSign = jest.fn();

jest.mock("@zondax/ledger-filecoin", () => ({
  FilecoinApp: jest.fn(() => ({
    getAddressAndPubKey: mockGetAddressAndPubKey,
    showAddressAndPubKey: mockShowAddressAndPubKey,
    sign: mockSign,
  })),
}));

jest.mock("../../hw/deviceAccess", () => ({
  withDevice: () => (job: (transport: unknown) => unknown) => job({}),
}));

const transport = {} as never;
const PATH = "44'/461'/0'/0/0";
const deviceAddress = {
  addrString: "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za",
  compressed_pk: Uint8Array.from([2, 171, 205, 239]),
};
const expectedPublicKey = "02abcdef";

const cbor = Buffer.from("filecoin-message-bytes").toString("base64");
const craftedTx = JSON.stringify({ cbor, message: { method: 0 } });

describe("filecoin framework signer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAddressAndPubKey.mockResolvedValue(deviceAddress);
    mockShowAddressAndPubKey.mockResolvedValue(deviceAddress);
  });

  const answerPerPath = (devicePath: string) => ({
    addrString: `f1-${devicePath}`,
    compressed_pk: Uint8Array.from(Buffer.from(devicePath)),
  });

  describe("getAddress", () => {
    it("reads the address without displaying it by default", async () => {
      const result = await createSigner(transport).getAddress(PATH);

      expect(mockGetAddressAndPubKey).toHaveBeenCalledWith(`m/${PATH}`);
      expect(mockShowAddressAndPubKey).not.toHaveBeenCalled();
      expect(result).toEqual({
        path: PATH,
        address: deviceAddress.addrString,
        publicKey: expectedPublicKey,
      });
    });

    it("displays the address on the device when verify is set", async () => {
      const result = await createSigner(transport).getAddress(PATH, { verify: true });

      expect(mockShowAddressAndPubKey).toHaveBeenCalledWith(`m/${PATH}`);
      expect(mockGetAddressAndPubKey).not.toHaveBeenCalled();
      expect(result.address).toBe(deviceAddress.addrString);
    });

    it.each(["44'/1'/0'/0/0", "44'/461'/0'/0/1", "44'/461'/0'/0/0"])(
      "returns the same address and public key as the legacy resolver for %s",
      async path => {
        mockGetAddressAndPubKey.mockImplementation(async (devicePath: string) =>
          answerPerPath(devicePath),
        );
        const legacy = filecoinResolver((_deviceId, job) => job(createDeviceSigner(transport)));

        const frameworkResult = await createSigner(transport).getAddress(path, {
          derivationMode: "",
        });
        const legacyResult = await legacy("device", { path } as never);

        expect(mockGetAddressAndPubKey).toHaveBeenCalledTimes(2);
        expect(mockGetAddressAndPubKey).toHaveBeenNthCalledWith(1, `m/${path}`);
        expect(mockGetAddressAndPubKey).toHaveBeenNthCalledWith(2, `m/${path}`);
        expect(frameworkResult.address).toBe(`f1-m/${path}`);
        expect(frameworkResult).toEqual(legacyResult);
      },
    );

    it.each(["44'/1'/0'/0/0", "44'/461'/0'/0/1", "44'/461'/0'/0/0"])(
      "resolves %s through the default-export getAddress with the path the device receives",
      async path => {
        mockGetAddressAndPubKey.mockImplementation(async (devicePath: string) =>
          answerPerPath(devicePath),
        );
        mockShowAddressAndPubKey.mockImplementation(async (devicePath: string) =>
          answerPerPath(devicePath),
        );

        const result = await filecoinSigner.getAddress("device", { path } as never);

        expect(mockGetAddressAndPubKey).toHaveBeenCalledWith(`m/${path}`);
        expect(result).toEqual({
          path,
          address: `f1-m/${path}`,
          publicKey: Buffer.from(`m/${path}`).toString("hex"),
        });

        await filecoinSigner.getAddress("device", { path, verify: true } as never);

        expect(mockShowAddressAndPubKey).toHaveBeenCalledWith(`m/${path}`);
      },
    );
  });

  describe("signTransaction", () => {
    const compact = Uint8Array.from({ length: 65 }, (_, i) => i);

    it("signs the decoded CBOR and returns the compact signature in base64", async () => {
      mockSign.mockResolvedValue({ signature_compact: compact });

      const signature = await createSigner(transport).signTransaction(PATH, craftedTx);

      expect(mockSign).toHaveBeenCalledWith(`m/${PATH}`, Buffer.from(cbor, "base64"));
      expect(signature).toBe(Buffer.from(compact).toString("base64"));
    });

    it("produces a signature that combine puts in the broadcast request as type 1", async () => {
      mockSign.mockResolvedValue({ signature_compact: compact });
      const message = {
        version: 0,
        to: "f1z4nykg7q6q5qnxs7h4zknhlqbqhq5jxcqm5qw4y",
        from: deviceAddress.addrString,
        nonce: 1,
        value: "1",
        gasLimit: 1,
        gasFeeCap: "1",
        gasPremium: "1",
        method: 0,
        params: "",
      };
      const tx = JSON.stringify({ cbor, message });

      const signature = await createSigner(transport).signTransaction(PATH, tx);
      const request = JSON.parse(combine(tx, [signature]));

      expect(request.signature).toEqual({ type: 1, data: Buffer.from(compact).toString("base64") });
    });

    it("rejects a crafted transaction without cbor before calling the device", async () => {
      await expect(
        createSigner(transport).signTransaction(PATH, JSON.stringify({ message: {} })),
      ).rejects.toThrow("missing cbor");
      expect(mockSign).not.toHaveBeenCalled();
    });

    it("rejects an empty signature", async () => {
      mockSign.mockResolvedValue({ signature_compact: new Uint8Array() });

      await expect(createSigner(transport).signTransaction(PATH, craftedTx)).rejects.toThrow(
        "no signature",
      );
    });
  });
});

describe("filecoin signer registration", () => {
  beforeAll(() => {
    resetCoinModulesForTests();
    registerCoinModules(coinModuleLoaders.filter(l => l.family === "filecoin"));
  });

  afterAll(() => resetCoinModulesForTests());

  it("resolves through getSigner so the generic coin framework can reach it", async () => {
    await expect(getSigner("filecoin")).resolves.toBe(filecoinSigner);
  });

  it("registers a signer and bridge extensions on the filecoin loader", () => {
    const loader = coinModuleLoaders.find(l => l.family === "filecoin");

    expect(loader?.loadSigner).toBeDefined();
    expect(loader?.loadBridgeExtensions).toBeDefined();
  });
});
