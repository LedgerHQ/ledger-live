import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { CasperSigner, CasperGetAddrResponse } from "./types";
import getAddressResolver from "./getAddress";

describe("getAddress resolver", () => {
  // Test fixtures
  const mockDeviceId = "device_123";
  const mockPath = "44'/506'/0'/0/0";
  const mockCurrency = getCryptoCurrencyById("casper");
  const mockDerivationMode = "casper_wallet";
  const mockPubKey = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  const mockDeviceAddress = "02CAFE0123456789ABCDEF";
  const mockDerivedAddress = `02${mockPubKey}`;

  let mockSigner: CasperSigner;
  let mockSignerContext: SignerContext<CasperSigner>;

  // Mock responses
  const createAddressResponse = (includeAddress: boolean): CasperGetAddrResponse => ({
    errorMessage: "",
    returnCode: 0x9000,
    publicKey: Buffer.from(mockPubKey, "hex"),
    Address: includeAddress ? mockDeviceAddress : "",
  });

  beforeEach(() => {
    jest.clearAllMocks();

    // Set up mocks
    mockSigner = {
      showAddressAndPubKey: jest.fn(),
      getAddressAndPubKey: jest.fn(),
      sign: jest.fn(),
    };

    mockSignerContext = jest.fn((_deviceId, callback) => callback(mockSigner));
  });

  const setupTest = (verify: boolean, includeAddress: boolean) => {
    const response = createAddressResponse(includeAddress);

    if (verify) {
      mockSigner.showAddressAndPubKey = jest.fn().mockResolvedValue(response);
    } else {
      mockSigner.getAddressAndPubKey = jest.fn().mockResolvedValue(response);
    }

    return getAddressResolver(mockSignerContext);
  };

  test("should return address from device when verify=false", async () => {
    const getAddressFn = setupTest(false, true);

    const result = await getAddressFn(mockDeviceId, {
      path: mockPath,
      verify: false,
      currency: mockCurrency,
      derivationMode: mockDerivationMode,
    });

    expect(mockSigner.getAddressAndPubKey).toHaveBeenCalledWith(mockPath);
    expect(mockSigner.showAddressAndPubKey).not.toHaveBeenCalled();

    expect(result).toEqual({
      path: mockPath,
      address: mockDeviceAddress.toLowerCase(),
      publicKey: mockPubKey,
    });
  });

  test("should return address from device when verify=true", async () => {
    const getAddressFn = setupTest(true, true);

    const result = await getAddressFn(mockDeviceId, {
      path: mockPath,
      verify: true,
      currency: mockCurrency,
      derivationMode: mockDerivationMode,
    });

    expect(mockSigner.showAddressAndPubKey).toHaveBeenCalledWith(mockPath);
    expect(mockSigner.getAddressAndPubKey).not.toHaveBeenCalled();

    expect(result).toEqual({
      path: mockPath,
      address: mockDeviceAddress.toLowerCase(),
      publicKey: mockPubKey,
    });
  });

  test("should derive address when not provided by device", async () => {
    const getAddressFn = setupTest(false, false);

    const result = await getAddressFn(mockDeviceId, {
      path: mockPath,
      verify: false,
      currency: mockCurrency,
      derivationMode: mockDerivationMode,
    });

    expect(result).toEqual({
      path: mockPath,
      address: mockDerivedAddress,
      publicKey: mockPubKey,
    });
  });

  test("should propagate errors from the signer", async () => {
    mockSigner.getAddressAndPubKey = jest.fn().mockRejectedValue(new Error("Device disconnected"));
    const getAddressFn = getAddressResolver(mockSignerContext);

    await expect(
      getAddressFn(mockDeviceId, {
        path: mockPath,
        verify: false,
        currency: mockCurrency,
        derivationMode: mockDerivationMode,
      }),
    ).rejects.toThrow("Device disconnected");
  });
});
