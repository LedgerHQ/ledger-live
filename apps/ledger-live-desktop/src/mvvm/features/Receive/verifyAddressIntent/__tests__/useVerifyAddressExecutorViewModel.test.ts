import { accountsSlice, remoteAccountsAdded } from "@domain/entity-account";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { renderHook, waitFor } from "tests/testSetup";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import type { VerifyAddressDeviceState } from "@features/platform-intent-verify-address";
import { readTokenById } from "@features/platform-currencies";
import getAddress from "@ledgerhq/live-common/hw/getAddress/index";
import { createFixtureTokenAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import { NEVER } from "rxjs";
import { AddressSchema } from "@domain/entity-network";
import { DerivationPathSchema, toDescriptorPath } from "@domain/entity-derivation-path";
import { useVerifyAddressExecutorViewModel } from "../useVerifyAddressExecutorViewModel";
import {
  VERIFY_ACCOUNT,
  VERIFY_ACCOUNT_STATE,
  VERIFY_SELECTION,
  verifyFixture,
} from "./verifyAddress.fixture";

jest.mock("@features/platform-currencies", () => ({
  ...jest.requireActual("@features/platform-currencies"),
  readTokenById: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/hw/getAddress/index", () => ({
  __esModule: true,
  default: jest.fn(),
}));

const mockGetAddress = jest.mocked(getAddress);
const getAddressActual = jest.requireActual<{ default: typeof getAddress }>(
  "@ledgerhq/live-common/hw/getAddress/index",
).default;
const GET_APP_AND_VERSION = [0xb0, 0x01];
const { token: USDT } = createFixtureTokenAccount();
const TOKEN_SELECTION = {
  ...VERIFY_SELECTION,
  assetId: CryptoOrTokenCurrencyIdSchema.parse(USDT.id),
};

function connectionToUnresponsiveDevice() {
  const silentLogger = { debug() {}, info() {}, warn() {}, error() {} };
  const dmk = {
    sendApdu: jest.fn((_args: { apdu: Uint8Array }) => new Promise<never>(() => {})),
    executeDeviceAction: jest.fn(() => ({ observable: NEVER, cancel: () => {} })),
    getLoggerFactory: () => () => silentLogger,
  };
  const connection = { dmk, sessionId: "session-1" } as unknown as DeviceConnectionResult;

  return { connection, dmk };
}

async function renderReadyViewModel(
  params: Partial<Parameters<typeof useVerifyAddressExecutorViewModel>[0]> = {},
  initialState: Record<string, unknown> = VERIFY_ACCOUNT_STATE,
) {
  const { result } = renderHook(
    () =>
      useVerifyAddressExecutorViewModel({
        selection: VERIFY_SELECTION,
        onExit: jest.fn(),
        ...params,
      }),
    { initialState },
  );
  await waitFor(() => expect(result.current).not.toBeNull());
  return { executor: () => result.current! };
}

async function startDeviceVerification(...args: Parameters<typeof renderReadyViewModel>) {
  const { executor } = await renderReadyViewModel(...args);
  const { connection, dmk } = connectionToUnresponsiveDevice();
  const states: VerifyAddressDeviceState[] = [];
  const subscription = executor()
    .intent.input.startAddressVerification(connection)
    .observable.subscribe(state => states.push(state));

  return { dmk, states, subscription };
}

describe("useVerifyAddressExecutorViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAddress.mockReset();
  });

  it("should check before the device shows anything that it derives the address shown, at its path", async () => {
    const shown = {
      type: "address",
      address: AddressSchema.parse("0x00000000219ab540356cBB839Cbe05303d7705Fa"),
      path: DerivationPathSchema.parse("m/44h/60h/0h/0/3"),
    } as const;

    const { executor } = await renderReadyViewModel({
      selection: { ...VERIFY_SELECTION, verification: shown },
    });

    expect(executor().deviceInitializationInput).toMatchObject({
      appName: "Ethereum",
      requiresDerivation: expect.objectContaining({ path: "44'/60'/0'/0/3" }),
    });
    expect(
      new Set(executor().deviceInitializationInput.expectedAccount?.acceptableDerivedAddresses),
    ).toEqual(new Set([shown.address]));
    expect(executor().intent.input.expectedAddress).toBe(shown.address);
  });

  it.each([
    {
      network: "optimism",
      path: "m/44h/60h/2h/0/0",
      devicePath: "44'/60'/2'/0/0",
      address: "0x00000000219ab540356cbb839cbe05303d7705fa",
      deviceAddress: "0x00000000219ab540356cBB839Cbe05303d7705Fa",
    },
    {
      network: "ripple",
      path: "m/44h/144h/2h/0/0",
      devicePath: "44'/144'/2'/0/0",
      address: "rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY",
      deviceAddress: "rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY",
    },
  ])(
    "derives the displayed address on $network for a descriptor-only account",
    async ({ network, path, devicePath, address, deviceAddress }) => {
      const descriptor = mockAddressAccountDescriptor({ network, path, key: address });
      const accountUUID = computeAccountUUID(descriptor);
      const selection = {
        accountUUID,
        assetId: CryptoOrTokenCurrencyIdSchema.parse(network),
        verification: {
          type: "address",
          path: descriptor.path,
          address: AddressSchema.parse(descriptor.key),
        },
      } as const;
      const { executor } = await renderReadyViewModel(
        { selection },
        {
          accounts: [],
          accountEntries: accountsSlice.reducer(
            undefined,
            remoteAccountsAdded([{ accountUUID, descriptor }]),
          ),
        },
      );
      expect(executor().deviceInitializationInput).toMatchObject({
        requiresDerivation: { currencyId: network, path: devicePath },
        expectedAccount: {
          acceptableDerivedAddresses: [deviceAddress],
        },
      });
      expect(executor().intent.input.expectedAddress).toBe(descriptor.key);
      mockGetAddress.mockResolvedValue({
        address: descriptor.key,
        publicKey: "",
        path: devicePath,
      });
      const { connection } = connectionToUnresponsiveDevice();
      const subscription = executor()
        .intent.input.startAddressVerification(connection)
        .observable.subscribe();
      try {
        await waitFor(() =>
          expect(mockGetAddress).toHaveBeenCalledWith(expect.anything(), {
            currency: expect.objectContaining({ id: network }),
            path: devicePath,
            verify: true,
          }),
        );
      } finally {
        subscription.unsubscribe();
      }
    },
  );

  it("should verify a token address in its parent app, tracked with the token's currency id", async () => {
    jest.mocked(readTokenById).mockResolvedValueOnce(USDT);

    const { executor } = await renderReadyViewModel({ selection: TOKEN_SELECTION });

    expect(executor().deviceInitializationInput).toMatchObject({ appName: "Ethereum" });
    expect(executor().analyticsProperties).toEqual({
      asset: USDT.id,
      network: "ethereum",
      flow: "receive",
    });
  });

  describe("device verification", () => {
    it("should ask the device to show the address at the verification path", async () => {
      const address = VERIFY_ACCOUNT.freshAddress;
      mockGetAddress.mockResolvedValue({ address, publicKey: "", path: "44'/60'/0'/0/0" });

      const { states, subscription } = await startDeviceVerification();

      await waitFor(() => expect(states).toContainEqual({ type: "confirmed", address }));
      expect(mockGetAddress).toHaveBeenCalledWith(expect.anything(), {
        currency: VERIFY_ACCOUNT.currency,
        path: "44'/60'/0'/0/0",
        verify: true,
      });
      subscription.unsubscribe();
    });

    it("should ask the device for the private address at the account's transparent path, checking the transparent one first", async () => {
      const zcash = verifyFixture("zcash");
      const shieldedAddress = AddressSchema.parse("u1shieldedaddressexample");
      const selection = {
        ...zcash.selection,
        verification: {
          type: "shieldedAddress",
          address: shieldedAddress,
          path: DerivationPathSchema.parse("m/32h/133h/0h"),
        },
      } as const;
      mockGetAddress.mockResolvedValue({
        address: shieldedAddress,
        publicKey: "",
        path: zcash.account.freshAddressPath,
      });

      const { executor } = await renderReadyViewModel(
        { selection },
        {
          ...zcash.state,
          accountReceives: {
            [selection.accountUUID]: {
              revision: 1,
              receive: {
                address: zcash.account.freshAddress,
                verification: {
                  type: "address",
                  path: toDescriptorPath(zcash.account.freshAddressPath),
                  address: zcash.account.freshAddress,
                },
                shielded: { address: shieldedAddress, verification: selection.verification },
              },
            },
          },
        },
      );
      const { connection } = connectionToUnresponsiveDevice();
      const states: VerifyAddressDeviceState[] = [];
      const subscription = executor()
        .intent.input.startAddressVerification(connection)
        .observable.subscribe(state => states.push(state));

      await waitFor(() =>
        expect(states).toContainEqual({ type: "confirmed", address: shieldedAddress }),
      );
      expect(mockGetAddress).toHaveBeenCalledWith(expect.anything(), {
        currency: zcash.account.currency,
        path: zcash.account.freshAddressPath,
        shielded: true,
        verify: true,
      });
      expect(
        new Set(executor().deviceInitializationInput.expectedAccount?.acceptableDerivedAddresses),
      ).toContain(zcash.account.freshAddress);
      subscription.unsubscribe();
    });

    it("should report the address as shown once a DMK signer starts its device action", async () => {
      mockGetAddress.mockImplementation(getAddressActual);

      const { dmk, states, subscription } = await startDeviceVerification();
      expect(states).toEqual([]);

      await waitFor(() => expect(dmk.executeDeviceAction).toHaveBeenCalled());
      expect(states).toEqual([{ type: "awaiting-confirmation" }]);
      subscription.unsubscribe();
    });

    it("should not report the address as shown for the app-and-version query a legacy signer starts with", async () => {
      mockGetAddress.mockImplementation(getAddressActual);
      const bitcoin = verifyFixture("bitcoin");

      const { dmk, states, subscription } = await startDeviceVerification(
        { selection: bitcoin.selection },
        bitcoin.state,
      );

      await waitFor(() => expect(dmk.sendApdu).toHaveBeenCalled());
      expect(Array.from(dmk.sendApdu.mock.calls[0][0].apdu.slice(0, 2))).toEqual(
        GET_APP_AND_VERSION,
      );
      expect(states).toEqual([]);
      subscription.unsubscribe();
    });
  });
});
