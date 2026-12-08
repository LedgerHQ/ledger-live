import { lastValueFrom } from "rxjs";
import Transport from "@ledgerhq/hw-transport";
import { candidateOf } from "@features/platform-account-discovery/testing";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { hederaConfig } from "./config";
import type { RunOnTransport } from "../../coin-modules/types";
import { deriveAccountDescriptor } from "./setup";

const getPublicKey = jest.fn();
jest.mock("@ledgerhq/hw-app-hedera", () => jest.fn().mockImplementation(() => ({ getPublicKey })));
const getAccountsForPublicKey = jest.fn();
jest.mock("@ledgerhq/coin-hedera/network/api", () => ({
  apiClient: { getAccountsForPublicKey: (...args: unknown[]) => getAccountsForPublicKey(...args) },
}));

LiveConfig.setConfig(hederaConfig);
const hedera = getCryptoCurrencyById("hedera");
const PUBLIC_KEY = "f381f94b116a99518739e1bb394d1c8de281055d48b01dbc1625eebb06021ce5";
const transport: Transport = Object.create(Transport.prototype);
const newScan = (): RunOnTransport => job => job(transport, new AbortController().signal);
const deriveAt = (runOnTransport: ReturnType<typeof newScan>, index: number) =>
  lastValueFrom(
    deriveAccountDescriptor(runOnTransport, hedera, candidateOf(hedera, "hederaBip44", index)),
  );

beforeEach(() => {
  jest.clearAllMocks();
  getPublicKey.mockResolvedValue(PUBLIC_KEY);
  getAccountsForPublicKey.mockResolvedValue([{ account: "0.0.11" }, { account: "0.0.22" }]);
});

describe("hedera deriveAccountDescriptor", () => {
  it("is the index-th account the mirror node lists for the key, at the legacy path, keyed on the account id and the device key", async () => {
    const scan = newScan();
    await expect(deriveAt(scan, 0)).resolves.toEqual({
      descriptor: expect.objectContaining({
        type: "address",
        key: `0.0.11:${PUBLIC_KEY}`,
        path: "m/44/3030",
      }),
      keyHasMoreAccounts: true,
    });
    await expect(deriveAt(scan, 1)).resolves.toEqual({
      descriptor: expect.objectContaining({ key: `0.0.22:${PUBLIC_KEY}`, path: "m/44/3030" }),
      keyHasMoreAccounts: false,
    });
    expect(getPublicKey).toHaveBeenCalledWith("44/3030");
    expect(getAccountsForPublicKey).toHaveBeenCalledWith(
      expect.objectContaining({ publicKey: PUBLIC_KEY }),
    );
  });

  it("reads the key and looks its accounts up once per scan", async () => {
    const scan = newScan();
    for (const index of [0, 1, 2]) await deriveAt(scan, index);
    expect(getPublicKey).toHaveBeenCalledTimes(1);
    expect(getAccountsForPublicKey).toHaveBeenCalledTimes(1);
    await deriveAt(newScan(), 0);
    expect(getPublicKey).toHaveBeenCalledTimes(2);
  });

  it("looks the accounts up again on another network sharing the path", async () => {
    const scan = newScan();
    const testnet = getCryptoCurrencyById("hedera_testnet");
    await deriveAt(scan, 0);
    getAccountsForPublicKey.mockResolvedValue([]);
    await expect(
      lastValueFrom(deriveAccountDescriptor(scan, testnet, candidateOf(testnet, "hederaBip44", 0))),
    ).resolves.toBeNull();
    expect(getAccountsForPublicKey).toHaveBeenCalledTimes(2);
  });

  it("ends the mode past the accounts of the key, and at once for a key with none", async () => {
    await expect(deriveAt(newScan(), 2)).resolves.toBeNull();
    getAccountsForPublicKey.mockResolvedValue([]);
    await expect(deriveAt(newScan(), 0)).resolves.toBeNull();
  });

  it("reads the key again after a failed lookup", async () => {
    const scan = newScan();
    getAccountsForPublicKey.mockRejectedValueOnce(new Error("mirror down"));
    await expect(deriveAt(scan, 0)).rejects.toThrow("mirror down");
    await expect(deriveAt(scan, 0)).resolves.toMatchObject({
      descriptor: { key: `0.0.11:${PUBLIC_KEY}` },
    });
  });
});
