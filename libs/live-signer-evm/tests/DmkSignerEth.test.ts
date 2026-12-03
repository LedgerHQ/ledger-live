import {
  ApduResponse,
  CommandResultFactory,
  CommandResultStatus,
  DeviceActionStatus,
  DeviceManagementKit,
} from "@ledgerhq/device-management-kit";
import { EIP712Message } from "@ledgerhq/types-live";
import { UserRefusedOnDevice } from "@ledgerhq/hw-transport/errors";
import { lastValueFrom, of } from "rxjs";
import { DmkSignerEth } from "../src/DmkSignerEth";
import { EthAppPleaseEnableContractData, EthAppTransactionSigningFailed } from "../src/errors";
import { SignerEthBuilder, SignTransactionDAStep } from "@ledgerhq/device-signer-kit-ethereum";
import { evmAddressBookProvider } from "../src/addressBook/evmAddressBookProvider";
import { getEnv } from "@ledgerhq/live-env";
import { ContextModuleBuilder } from "@ledgerhq/context-module";

jest.mock("@ledgerhq/live-env", () => ({
  getEnv: jest.fn(),
}));

describe("DmkSignerEth", () => {
  const dmkMock = {
    executeDeviceAction: jest.fn(),
    sendCommand: jest.fn(),
    getLoggerFactory: jest.fn().mockReturnValue(() => ({
      tag: jest.fn().mockReturnThis(),
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    })),
  };
  let signer: DmkSignerEth;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getEnv).mockReturnValue("https://global.api.prd.ledger.com/cal" as never);

    signer = new DmkSignerEth(dmkMock as unknown as DeviceManagementKit, "sessionId");
  });

  describe("getAddress", () => {
    it("should get the address without boolDisplay and boolChainCode", async () => {
      // GIVEN
      const path = "path";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Completed,
          output: {
            address: "address",
            publicKey: "publicKey",
            chainCode: undefined,
          },
        }),
      });

      // WHEN
      const result = await signer.getAddress(path);

      // THEN – DMK is invoked with Ethereum app and a task (exact input shape may vary with signer-kit version)
      expect(dmkMock.executeDeviceAction).toHaveBeenCalledWith(
        expect.objectContaining({
          deviceAction: expect.objectContaining({
            input: expect.objectContaining({
              appName: "Ethereum",
              skipOpenApp: true,
              task: expect.any(Function),
            }),
          }),
          sessionId: "sessionId",
        }),
      );
      expect(result).toEqual({
        address: "address",
        publicKey: "publicKey",
        chainCode: undefined,
      });
    });

    it("should get the address with boolDisplay and boolChainCode", async () => {
      // GIVEN
      const path = "path";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Completed,
          output: {
            address: "address",
            publicKey: "publicKey",
            chainCode: "chainCode",
          },
        }),
      });

      // WHEN
      const result = await signer.getAddress(path, true, true);

      // THEN – DMK is invoked with Ethereum app and a task
      expect(dmkMock.executeDeviceAction).toHaveBeenCalledWith(
        expect.objectContaining({
          deviceAction: expect.objectContaining({
            input: expect.objectContaining({
              appName: "Ethereum",
              skipOpenApp: true,
              task: expect.any(Function),
            }),
          }),
          sessionId: "sessionId",
        }),
      );
      expect(result).toEqual({
        address: "address",
        publicKey: "publicKey",
        chainCode: "chainCode",
      });
    });

    it("should throw the error if the device action is failed", async () => {
      // GIVEN
      const path = "path";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Error,
          error: new Error("error"),
        }),
      });

      // WHEN
      try {
        await signer.getAddress(path);
        fail("should throw an error");
      } catch (error) {
        // THEN
        expect(error).toEqual(new Error());
      }
    });

    it.each([
      DeviceActionStatus.NotStarted,
      DeviceActionStatus.Pending,
      DeviceActionStatus.Stopped,
    ])(`should throw an error if the device action status is %s`, async status => {
      // GIVEN
      const path = "path";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status,
        }),
      });

      // WHEN
      try {
        await signer.getAddress(path);
        fail("should throw an error");
      } catch (error) {
        // THEN
        expect(error).toEqual(new Error("Unknown device action status"));
      }
    });

    it("should forward parsed chainId to signer getAddress options (regression guard for DMK/signer-kit bumps)", async () => {
      // GIVEN – spy on the inner signer so we assert options.chainId is passed regardless of DMK input shape
      const path = "44'/60'/0'/0/0";
      const chainId = "1";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Completed,
          output: {
            address: "0xaddr",
            publicKey: "0xpub",
            chainCode: undefined,
          },
        }),
      });
      const signerEth = (signer as unknown as { signer: { getAddress: jest.Mock } }).signer;
      const getAddressSpy = jest.spyOn(signerEth, "getAddress");

      // WHEN
      await signer.getAddress(path, false, false, chainId);

      // THEN – signer.getAddress must be called with parsed numeric chainId in options
      expect(getAddressSpy).toHaveBeenCalledWith(
        path,
        expect.objectContaining({
          checkOnDevice: false,
          returnChainCode: false,
          skipOpenApp: true,
          chainId: 1,
        }),
      );
    });

    it.each([
      ["non-numeric", "abc"],
      ["zero", "0"],
      ["negative", "-1"],
      ["float", "1.5"],
      ["empty string", ""],
      ["NaN", "NaN"],
    ])("should omit chaindId when input is invalid: %s", async (_label, invalidChainId) => {
      // GIVEN
      const signerEth = (signer as unknown as { signer: { getAddress: jest.Mock } }).signer;
      const getAddressSpy = jest.spyOn(signerEth, "getAddress");

      // WHEN
      await signer.getAddress("44'/60'/0'/0/0", false, false, invalidChainId);

      // THEN
      expect(getAddressSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          chainId: undefined,
        }),
      );
    });
  });

  describe("signPersonalMessage", () => {
    it("should sign the personal message", async () => {
      // GIVEN
      const path = "path";
      const messageHex = "0x010203040506";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Completed,
          output: {
            r: "0x01",
            s: "0x02",
            v: 0x03,
          },
        }),
      });

      // WHEN
      const result = await lastValueFrom(signer.signPersonalMessage(path, messageHex));

      // THEN
      expect(dmkMock.executeDeviceAction).toHaveBeenCalledWith(
        expect.objectContaining({
          deviceAction: expect.objectContaining({
            input: expect.objectContaining({
              requiredUserInteraction: "sign-personal-message",
              appName: "Ethereum",
              task: expect.any(Function),
            }),
          }),
          sessionId: "sessionId",
        }),
      );
      expect(result).toEqual({
        type: "signer.evm.signed",
        value: {
          r: "01",
          s: "02",
          v: 3,
        },
      });
    });

    it("should throw an error if the message is invalid", async () => {
      // GIVEN
      const path = "path";
      const messageHex = "invalid";

      // WHEN
      try {
        await lastValueFrom(signer.signPersonalMessage(path, messageHex));
        fail("should throw an error");
      } catch (error) {
        // THEN
        expect(error).toEqual(new Error("Invalid message"));
      }
    });

    it("should throw the error if the device action is failed", async () => {
      // GIVEN
      const path = "path";
      const messageHex = "0x010203040506";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Error,
          error: new Error("error"),
        }),
      });

      // WHEN
      try {
        await lastValueFrom(signer.signPersonalMessage(path, messageHex));
        fail("should throw an error");
      } catch (error) {
        // THEN
        expect(error).toEqual(new Error());
      }
    });
  });

  describe("signTransaction", () => {
    it("should sign the transaction", async () => {
      // GIVEN
      const path = "path";
      const rawTxHex = "0x010203040506";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Completed,
          output: {
            r: "0x01",
            s: "0x02",
            v: 0x03,
          },
        }),
      });

      // WHEN
      const result = await lastValueFrom(signer.signTransaction(path, rawTxHex));

      // THEN
      expect(dmkMock.executeDeviceAction).toHaveBeenCalledWith(
        expect.objectContaining({
          deviceAction: expect.objectContaining({
            input: expect.objectContaining({
              derivationPath: "path",
              transaction: Uint8Array.from([0x01, 0x02, 0x03, 0x04, 0x05, 0x06]),
              options: expect.objectContaining({
                skipOpenApp: true,
              }),
            }),
          }),
          sessionId: "sessionId",
        }),
      );
      expect(result).toEqual({
        type: "signer.evm.signed",
        value: {
          r: "01",
          s: "02",
          v: 3,
        },
      });
    });

    it("should sign the transaction with a domain", async () => {
      // GIVEN
      const path = "path";
      const rawTxHex = "0x010203040506";
      const domain = "vitalik.eth";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Completed,
          output: {
            r: "0x01",
            s: "0x02",
            v: 0x03,
          },
        }),
      });

      // WHEN
      const result = await lastValueFrom(
        signer.signTransaction(path, rawTxHex, {
          domains: [
            {
              registry: "ens",
              domain,
              address: "0x",
              type: "forward",
            },
          ],
        }),
      );

      // THEN
      expect(dmkMock.executeDeviceAction).toHaveBeenCalledWith(
        expect.objectContaining({
          deviceAction: expect.objectContaining({
            input: expect.objectContaining({
              derivationPath: "path",
              transaction: Uint8Array.from([0x01, 0x02, 0x03, 0x04, 0x05, 0x06]),
              options: expect.objectContaining({
                skipOpenApp: true,
              }),
            }),
          }),
          sessionId: "sessionId",
        }),
      );
      expect(result).toEqual({
        type: "signer.evm.signed",
        value: {
          r: "01",
          s: "02",
          v: 3,
        },
      });
    });

    it("should throw an error if the transaction is invalid", async () => {
      // GIVEN
      const path = "path";
      const rawTxHex = "invalid";

      // WHEN
      try {
        await signer.signTransaction(path, rawTxHex);
        fail("should throw an error");
      } catch (error) {
        // THEN
        expect(error).toEqual(new Error("Invalid transaction"));
      }
    });

    describe("when the device answers 0x6a80", () => {
      const invalidData = {
        _tag: "EthAppCommandError",
        errorCode: "6a80",
        message: "Invalid data",
      };
      const signingStep = {
        status: DeviceActionStatus.Pending,
        intermediateValue: { step: SignTransactionDAStep.SIGN_TRANSACTION },
      };
      const failWith = (error: unknown) =>
        dmkMock.executeDeviceAction.mockReturnValue({
          observable: of(signingStep, { status: DeviceActionStatus.Error, error }),
        });
      const failBeforeSigning = (error: unknown) =>
        dmkMock.executeDeviceAction.mockReturnValue({
          observable: of({ status: DeviceActionStatus.Error, error }),
        });
      const signAndCatch = () =>
        lastValueFrom(signer.signTransaction("path", "0x010203040506")).catch(e => e);
      const answerConfiguration = (bytes: number[], statusCode = [0x90, 0x00]) =>
        dmkMock.sendCommand.mockImplementation(async ({ command }) =>
          command.parseResponse(
            new ApduResponse({
              statusCode: Uint8Array.from(statusCode),
              data: Uint8Array.from(bytes),
            }),
          ),
        );

      it("asks to enable the setting only when blind signing is off", async () => {
        failWith(invalidData);
        answerConfiguration([0x10, 0x01, 0x18, 0x00]);

        const error = await signAndCatch();

        expect(error).toBeInstanceOf(EthAppPleaseEnableContractData);
        expect(error.name).toBe("EthAppPleaseEnableContractData");
        expect(error.message).toBe(
          "Please enable Blind signing or Contract data in the Ethereum app Settings (code: 0x6a80, blind signing: off)",
        );
        expect(error.cause).toBe(invalidData);
        expect(error.statusCode).toBeUndefined();
        expect(dmkMock.sendCommand).toHaveBeenCalledWith(
          expect.objectContaining({ sessionId: "sessionId", abortTimeout: 3000 }),
        );
      });

      it("reads the configuration with a GET_APP_CONFIGURATION APDU", async () => {
        failWith(invalidData);
        answerConfiguration([0x00, 0x01, 0x18, 0x00]);

        await signAndCatch();

        const [{ command }] = dmkMock.sendCommand.mock.calls[0];
        expect(Array.from(command.getApdu().getRawApdu())).toEqual([0xe0, 0x06, 0x00, 0x00, 0x00]);
      });

      it("doesn't point to the setting when blind signing is on", async () => {
        failWith(invalidData);
        answerConfiguration([0x01, 0x01, 0x18, 0x00]);

        const error = await signAndCatch();

        expect(error).toBeInstanceOf(EthAppTransactionSigningFailed);
        expect(error.name).toBe("EthAppTransactionSigningFailed");
        expect(error.statusWord).toBe(0x6a80);
        expect(error.statusCode).toBeUndefined();
        expect(error.blindSigningEnabled).toBe(true);
        expect(error.message).toBe(
          "The Ethereum app couldn't sign this transaction (code: 0x6a80, blind signing: on)",
        );
        expect(error.cause).toBe(invalidData);
      });

      it.each([
        ["a response without configuration bytes", () => answerConfiguration([])],
        ["a three-byte configuration", () => answerConfiguration([0x01, 0x01, 0x18])],
        ["an error status", () => answerConfiguration([0x01, 0x01, 0x18, 0x00], [0x6d, 0x00])],
        [
          "a rejected command",
          () => dmkMock.sendCommand.mockRejectedValue(new Error("session closed")),
        ],
        [
          "a failed command result",
          () => dmkMock.sendCommand.mockResolvedValue({ status: CommandResultStatus.Error }),
        ],
      ])("doesn't claim the setting is off after %s", async (_name, arrange) => {
        failWith(invalidData);
        arrange();

        const error = await signAndCatch();

        expect(error).toBeInstanceOf(EthAppTransactionSigningFailed);
        expect(error.name).toBe("EthAppTransactionSigningFailed");
        expect(error.blindSigningEnabled).toBeUndefined();
        expect(error.message).toBe(
          "The Ethereum app couldn't sign this transaction (code: 0x6a80, blind signing: unknown)",
        );
      });

      it("doesn't ask to enable the setting when signing was never reached", async () => {
        failBeforeSigning(invalidData);

        const error = await signAndCatch();

        expect(error).toBeInstanceOf(EthAppTransactionSigningFailed);
        expect(error.name).toBe("EthAppTransactionSigningFailed");
        expect(error).not.toBeInstanceOf(EthAppPleaseEnableContractData);
        expect(error.blindSigningEnabled).toBeUndefined();
        expect(error.message).toBe(
          "The Ethereum app couldn't sign this transaction (code: 0x6a80, blind signing: unknown)",
        );
        expect(error.cause).toBe(invalidData);
        expect(dmkMock.sendCommand).not.toHaveBeenCalled();
      });

      it("emits the signing event before the error while the setting is being read", async () => {
        failWith(invalidData);
        answerConfiguration([0x01, 0x01, 0x18, 0x00]);
        const seen: string[] = [];

        await new Promise<void>(resolve =>
          signer.signTransaction("path", "0x010203040506").subscribe({
            next: event => seen.push(event.type),
            error: e => {
              seen.push(e.name);
              resolve();
            },
          }),
        );

        expect(seen).toEqual(["signer.evm.signing", "EthAppTransactionSigningFailed"]);
      });

      it("waits for the setting although the device action has already completed", async () => {
        failWith(invalidData);
        dmkMock.sendCommand.mockImplementation(
          () =>
            new Promise(resolve =>
              setTimeout(
                () => resolve(CommandResultFactory({ data: true as boolean | undefined }) as never),
                10,
              ),
            ),
        );

        const error = await signAndCatch();

        expect(error).toBeInstanceOf(EthAppTransactionSigningFailed);
        expect(error.name).toBe("EthAppTransactionSigningFailed");
        expect(error.blindSigningEnabled).toBe(true);
      });

      it("emits no error when unsubscribed while the setting is being read", async () => {
        failWith(invalidData);
        let resolveCommand: (value: unknown) => void = () => undefined;
        dmkMock.sendCommand.mockImplementation(
          () => new Promise(resolve => (resolveCommand = resolve)),
        );
        const next = jest.fn();
        const errored = jest.fn();

        const subscription = signer
          .signTransaction("path", "0x010203040506")
          .subscribe({ next, error: errored });
        await Promise.resolve();
        expect(dmkMock.sendCommand).toHaveBeenCalled();
        subscription.unsubscribe();
        resolveCommand(CommandResultFactory({ data: true as boolean | undefined }));
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(next).toHaveBeenCalledTimes(1);
        expect(next).toHaveBeenCalledWith({ type: "signer.evm.signing" });
        expect(errored).not.toHaveBeenCalled();
      });

      it("doesn't read the setting for other errors", async () => {
        failWith({
          _tag: "EthAppCommandError",
          errorCode: "6985",
          message: "Condition not satisfied",
        });

        const error = await signAndCatch();

        expect(error).toBeInstanceOf(UserRefusedOnDevice);
        expect(dmkMock.sendCommand).not.toHaveBeenCalled();
      });
    });

    it("should emit transaction-checks-opt-in-triggered event", async () => {
      // GIVEN
      const path = "path";
      const rawTxHex = "0x010203040506";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of(
          {
            status: DeviceActionStatus.Pending,
            intermediateValue: {
              step: "WEB3_CHECKS_OPT_IN",
            },
          },
          {
            status: DeviceActionStatus.Completed,
            output: {
              r: "0x01",
              s: "0x02",
              v: 0x03,
            },
          },
        ),
      });

      // WHEN
      const result = await lastValueFrom(signer.signTransaction(path, rawTxHex));

      // THEN
      expect(dmkMock.executeDeviceAction).toHaveBeenCalledWith(
        expect.objectContaining({
          deviceAction: expect.objectContaining({
            input: expect.objectContaining({
              derivationPath: "path",
              transaction: Uint8Array.from([0x01, 0x02, 0x03, 0x04, 0x05, 0x06]),
            }),
          }),
          sessionId: "sessionId",
        }),
      );
      expect(result).toEqual({
        type: "signer.evm.signed",
        value: {
          r: "01",
          s: "02",
          v: 3,
        },
      });
    });

    it("should emit transaction-checks-opt-in event", async () => {
      // GIVEN
      const path = "path";
      const rawTxHex = "0x010203040506";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Pending,
          intermediateValue: {
            step: SignTransactionDAStep.WEB3_CHECKS_OPT_IN_RESULT,
            result: true,
          },
        }),
      });

      // WHEN
      const result = await lastValueFrom(signer.signTransaction(path, rawTxHex));

      // THEN
      expect(result).toEqual({
        type: "signer.evm.transaction-checks-opt-in",
      });
    });

    it("should emit transaction-checks-opt-out event", async () => {
      // GIVEN
      const path = "path";
      const rawTxHex = "0x010203040506";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Pending,
          intermediateValue: {
            step: SignTransactionDAStep.WEB3_CHECKS_OPT_IN_RESULT,
            result: false,
          },
        }),
      });

      // WHEN
      const result = await lastValueFrom(signer.signTransaction(path, rawTxHex));

      // THEN
      expect(result).toEqual({
        type: "signer.evm.transaction-checks-opt-out",
      });
    });
  });

  describe("clearSignTransaction", () => {
    it("should sign the transaction", async () => {
      // GIVEN
      const path = "path";
      const rawTxHex = "0x010203040506";
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Completed,
          output: {
            r: "0x01",
            s: "0x02",
            v: 0x03,
          },
        }),
      });

      // WHEN
      const result = await lastValueFrom(signer.clearSignTransaction(path, rawTxHex, {}, false));

      // THEN
      expect(dmkMock.executeDeviceAction).toHaveBeenCalledWith(
        expect.objectContaining({
          deviceAction: expect.objectContaining({
            input: expect.objectContaining({
              derivationPath: "path",
              transaction: Uint8Array.from([0x01, 0x02, 0x03, 0x04, 0x05, 0x06]),
            }),
          }),
          sessionId: "sessionId",
        }),
      );
      expect(result).toEqual({
        type: "signer.evm.signed",
        value: {
          r: "01",
          s: "02",
          v: 3,
        },
      });
    });
  });

  describe("signEIP712Message", () => {
    it("should sign the EIP712 message", async () => {
      // GIVEN
      const path = "path";
      const message = { message: "message" } as unknown as EIP712Message;
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Completed,
          output: {
            r: "0x01",
            s: "0x02",
            v: 0x03,
          },
        }),
      });

      // WHEN
      const result = await lastValueFrom(signer.signEIP712Message(path, message));

      // THEN
      expect(dmkMock.executeDeviceAction).toHaveBeenCalledWith(
        expect.objectContaining({
          deviceAction: expect.objectContaining({
            input: expect.objectContaining({
              derivationPath: "path",
              data: { message: "message" },
            }),
          }),
          sessionId: "sessionId",
        }),
      );
      expect(result).toEqual({
        type: "signer.evm.signed",
        value: {
          r: "01",
          s: "02",
          v: 3,
        },
      });
    });

    it("should throw the error if the device action is failed", async () => {
      // GIVEN
      const path = "path";
      const message = { message: "message" } as unknown as EIP712Message;
      dmkMock.executeDeviceAction.mockReturnValue({
        observable: of({
          status: DeviceActionStatus.Error,
          error: new Error("error"),
        }),
      });

      // WHEN
      try {
        await lastValueFrom(signer.signEIP712Message(path, message));
        fail("should throw an error");
      } catch (error) {
        // THEN
        expect(error).toEqual(new Error());
      }
    });
  });

  describe("setLoadConfig", () => {
    it("should do nothing", () => {
      // WHEN
      signer.setLoadConfig({});

      // THEN
      expect(dmkMock.executeDeviceAction).not.toHaveBeenCalled();
    });
  });

  describe("signEIP712HashedMessage", () => {
    it("should throw an error", async () => {
      // GIVEN
      const path = "path";
      const domainSeparatorHex = "domainSeparatorHex";
      const hashStructMessageHex = "hashStructMessageHex";

      // WHEN
      try {
        await lastValueFrom(
          signer.signEIP712HashedMessage(path, domainSeparatorHex, hashStructMessageHex),
        );
        fail("should throw an error");
      } catch (error) {
        // THEN
        expect(error).toEqual(new Error("Method not implemented."));
      }
    });
  });

  describe("CAL config wiring", () => {
    let setCalConfigSpy: jest.SpyInstance;

    beforeEach(() => {
      setCalConfigSpy = jest.spyOn(ContextModuleBuilder.prototype, "setCalConfig");
    });

    afterEach(() => {
      setCalConfigSpy.mockRestore();
    });

    it("passes prod mode and the env URL with /v1 for a prod endpoint", () => {
      const url = "https://global.api.prd.ledger.com/cal";
      jest.mocked(getEnv).mockReturnValue(url as never);

      new DmkSignerEth(dmkMock as unknown as DeviceManagementKit, "sessionId");

      expect(setCalConfigSpy).toHaveBeenCalledWith({
        url: `${url}/v1`,
        mode: "prod",
        branch: "main",
      });
    });

    it("passes test mode when CAL_SERVICE_URL contains 'ledger-test'", () => {
      const url = "https://global.api.stg.ledger-test.com/cal";
      jest.mocked(getEnv).mockReturnValue(url as never);

      new DmkSignerEth(dmkMock as unknown as DeviceManagementKit, "sessionId");

      expect(setCalConfigSpy).toHaveBeenCalledWith({
        url: `${url}/v1`,
        mode: "test",
        branch: "main",
      });
    });

    it("passes test mode when CAL_SERVICE_URL contains '.stg.' but not 'ledger-test'", () => {
      const url = "https://global.api.stg.example.com/cal";
      jest.mocked(getEnv).mockReturnValue(url as never);

      new DmkSignerEth(dmkMock as unknown as DeviceManagementKit, "sessionId");

      expect(setCalConfigSpy).toHaveBeenCalledWith({
        url: `${url}/v1`,
        mode: "test",
        branch: "main",
      });
    });
  });
  describe("address book", () => {
    const addressBook = {
      ledgerAccounts: [],
      contactGroups: [
        {
          contactName: "Ben",
          groupHandle: new Uint8Array(64).fill(0xab),
          hmacProof: new Uint8Array(32).fill(0xcd),
          externalAddresses: [],
        },
      ],
    };
    let withAddressBookSpy: jest.SpyInstance;

    beforeEach(() => {
      withAddressBookSpy = jest.spyOn(SignerEthBuilder.prototype, "withAddressBook");
    });

    afterEach(() => {
      withAddressBookSpy.mockRestore();
      evmAddressBookProvider.clearSource();
    });

    it("does not provide an address book when no source is registered", () => {
      new DmkSignerEth(dmkMock as unknown as DeviceManagementKit, "sessionId");

      expect(withAddressBookSpy).not.toHaveBeenCalled();
    });

    it("does not provide an address book when the source has nothing to give", () => {
      evmAddressBookProvider.setSource(() => undefined);

      new DmkSignerEth(dmkMock as unknown as DeviceManagementKit, "sessionId");

      expect(withAddressBookSpy).not.toHaveBeenCalled();
    });

    it("keeps building the signer when the source throws", () => {
      evmAddressBookProvider.setSource(() => {
        throw new Error("store is not ready");
      });

      const signer = new DmkSignerEth(dmkMock as unknown as DeviceManagementKit, "sessionId");

      expect(signer.signer).toBeDefined();
      expect(withAddressBookSpy).not.toHaveBeenCalled();
    });

    it("reads the source once and hands the snapshot to the builder", () => {
      const source = jest.fn(() => addressBook);
      evmAddressBookProvider.setSource(source);

      new DmkSignerEth(dmkMock as unknown as DeviceManagementKit, "sessionId");

      expect(source).toHaveBeenCalledTimes(1);
      expect(withAddressBookSpy).toHaveBeenCalledWith(addressBook);
    });
  });
});
