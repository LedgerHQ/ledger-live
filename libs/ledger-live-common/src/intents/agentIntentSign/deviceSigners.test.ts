import { Subject } from "rxjs";
import { DeviceActionStatus } from "@ledgerhq/device-management-kit";
import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";

let signerStates: Subject<unknown>;
const cancel = jest.fn();
const signEvmTransaction = jest.fn(() => ({ observable: signerStates.asObservable(), cancel }));
const signSolanaTransaction = jest.fn();

jest.mock("@ledgerhq/live-signer-evm", () => ({
  DmkSignerEth: jest.fn().mockImplementation(() => ({
    signer: { signTransaction: signEvmTransaction },
  })),
}));

jest.mock("@ledgerhq/live-signer-solana", () => ({
  DmkSignerSol: jest.fn().mockImplementation(() => ({ signTransaction: signSolanaTransaction })),
}));

import { signEvmTransactionOnSession, signSolanaTransactionOnSession } from "./deviceSigners";

const SESSION = { dmk: {} as DeviceManagementKit, sessionId: "session-1" };
const EVM_PATH = "44'/60'/0'/0/0";
const SOLANA_PATH = "44'/501'/0'";
const TRANSACTION = new Uint8Array([0x02, 0xf8, 0x6c]);
const EVM_SIGNATURE = { r: "0x01", s: "0x02", v: 1 };

beforeEach(() => {
  signerStates = new Subject<unknown>();
  jest.clearAllMocks();
});

describe("signEvmTransactionOnSession", () => {
  it("should sign the exact bytes without opening the app and resolve the signature", async () => {
    const signing = signEvmTransactionOnSession(
      SESSION,
      EVM_PATH,
      TRANSACTION,
      new AbortController().signal,
    );
    signerStates.next({ status: DeviceActionStatus.Completed, output: EVM_SIGNATURE });

    await expect(signing).resolves.toEqual(EVM_SIGNATURE);
    expect(signEvmTransaction).toHaveBeenCalledWith(EVM_PATH, TRANSACTION, { skipOpenApp: true });
  });

  it("should resolve after a blind-signing fallback step", async () => {
    const signing = signEvmTransactionOnSession(
      SESSION,
      EVM_PATH,
      TRANSACTION,
      new AbortController().signal,
    );
    signerStates.next({
      status: DeviceActionStatus.Pending,
      intermediateValue: { step: "signer.eth.steps.blindSignTransactionFallback" },
    });
    signerStates.next({ status: DeviceActionStatus.Completed, output: EVM_SIGNATURE });

    await expect(signing).resolves.toEqual(EVM_SIGNATURE);
  });

  it("should reject a refusal on the device as UserRefusedOnDevice", async () => {
    const signing = signEvmTransactionOnSession(
      SESSION,
      EVM_PATH,
      TRANSACTION,
      new AbortController().signal,
    );
    signerStates.next({
      status: DeviceActionStatus.Error,
      error: { _tag: "EthAppCommandError", errorCode: "6985" },
    });

    await expect(signing).rejects.toMatchObject({ name: "UserRefusedOnDevice" });
  });

  it("should cancel the device action when aborted", async () => {
    const controller = new AbortController();
    const signing = signEvmTransactionOnSession(SESSION, EVM_PATH, TRANSACTION, controller.signal);

    controller.abort();

    await expect(signing).rejects.toBeInstanceOf(Error);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(signerStates.observed).toBe(false);
  });

  it("should not start signing when already aborted", async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      signEvmTransactionOnSession(SESSION, EVM_PATH, TRANSACTION, controller.signal),
    ).rejects.toBeInstanceOf(Error);
    expect(signEvmTransaction).not.toHaveBeenCalled();
  });
});

describe("signSolanaTransactionOnSession", () => {
  it("should sign the exact bytes and return the signature bytes", async () => {
    const signature = Buffer.alloc(64, 0xab);
    signSolanaTransaction.mockResolvedValue({ signature });

    const result = await signSolanaTransactionOnSession(
      SESSION,
      SOLANA_PATH,
      TRANSACTION,
      new AbortController().signal,
    );

    expect(signSolanaTransaction).toHaveBeenCalledWith(SOLANA_PATH, TRANSACTION);
    expect(result).toEqual(new Uint8Array(signature));
  });

  it("should not start signing when already aborted", async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      signSolanaTransactionOnSession(SESSION, SOLANA_PATH, TRANSACTION, controller.signal),
    ).rejects.toBeInstanceOf(Error);
    expect(signSolanaTransaction).not.toHaveBeenCalled();
  });
});
