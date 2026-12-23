import BigNumber from "bignumber.js";
import { lastValueFrom } from "rxjs";
import { tap, toArray } from "rxjs/operators";
import { genericSignOperation } from "../signOperation";
import { FeeNotLoaded, UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import { getCoinModuleApi } from "../api";
import { getBridgeApi } from "../bridge";
import { admitTransferToSign } from "../sponsoredTransfer";
import { buildOptimisticOperation } from "../utils";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { ExpertModeRequired } from "@ledgerhq/coin-cosmos/errors";
import { RETURN_CODES } from "@ledgerhq/coin-cosmos/types/index";
import { LegacySignerCosmos } from "@ledgerhq/live-signer-cosmos";
import { getDeviceSignOptions } from "../../../families/cosmos/bridge/api";
import { createSigner as createCosmosSigner } from "../../../families/cosmos/signer";

jest.mock("../api", () => ({
  getCoinModuleApi: jest.fn(),
}));

jest.mock("../bridge", () => ({
  getBridgeApi: jest.fn(),
}));

jest.mock("@ledgerhq/live-signer-cosmos", () => ({
  LegacySignerCosmos: jest.fn(),
  DmkSignerCosmos: jest.fn(),
}));

jest.mock("../sponsoredTransfer", () => ({
  ...jest.requireActual("../sponsoredTransfer"),
  admitTransferToSign: jest.fn(),
}));

jest.mock("../utils", () => ({
  ...jest.requireActual("../utils"),
  buildOptimisticOperation: jest.fn(),
}));

describe("genericSignOperation", () => {
  const mockSignerContext = jest.fn();
  const mockSigner = {
    getAddress: jest.fn(),
    signTransaction: jest.fn(),
  };

  const transaction = {
    amount: new BigNumber(100_000),
    fees: new BigNumber(500),
    tag: 1234,
    recipient: "rRecipient",
    family: "xrp",
    recipientDomain: {
      domain: "recipient.gen",
      address: "recipient-address",
    },
  } as any;

  const craftTransaction = jest.fn();
  // The framework threads a context and calls `craftTransactionData(context, intent)`; mirror the
  // default impl (`{ type: "none" }`).
  const craftTransactionData = () => ({ type: "none" });

  beforeEach(() => {
    jest.clearAllMocks();

    craftTransaction.mockResolvedValue({ transaction: "unsignedTx" });
    (getCoinModuleApi as jest.Mock).mockReturnValue({
      craftTransaction,
      craftTransactionData,
      getAccountInfo: jest.fn().mockResolvedValue("pubKey"),
      combine: jest.fn().mockResolvedValue("signedTx"),
      getNextSequence: jest.fn().mockResolvedValue(1n),
    });

    (buildOptimisticOperation as jest.Mock).mockReturnValue({ id: "mock-op" });
    (getBridgeApi as jest.Mock).mockResolvedValue({});

    mockSigner.getAddress.mockResolvedValue({ publicKey: "pubKey" });
    mockSigner.signTransaction.mockResolvedValue("sig");
    mockSignerContext.mockImplementation(async (_deviceId, cb) => cb(mockSigner));
  });

  const account = {
    freshAddressPath: "44'/144'/0'/0/0",
    freshAddress: "rTestAddress",
    address: "rTestAddress",
    currency: { id: "ripple", name: "ripple", units: [{ name: "ripple", code: "XRP" }] },
  } as any;

  it("emits full sign operation flow and forwards destination tag to craftTransaction", async () => {
    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);
    const observable = signOperation({ account, transaction, deviceId: "" });

    const events = await lastValueFrom(observable.pipe(toArray()));

    expect(events[0]).toEqual({ type: "device-signature-requested" });
    expect(events[1]).toEqual({ type: "device-signature-granted" });
    expect(events[2]).toEqual({
      type: "signed",
      signedOperation: {
        operation: { id: "mock-op" },
        signature: "signedTx",
      },
    });

    expect(mockSigner.signTransaction).toHaveBeenCalledTimes(1);
    expect(mockSigner.signTransaction).toHaveBeenCalledWith("44'/144'/0'/0/0", "unsignedTx", {
      domain: "recipient.gen",
      address: "recipient-address",
      derivationMode: undefined,
    });
    expect(craftTransaction).toHaveBeenCalledTimes(1);
    expect(craftTransaction).toHaveBeenCalledWith(
      expect.anything(), // context (framework v6)
      expect.objectContaining({
        memo: { type: "map", memos: new Map([["destinationTag", "1234"]]) },
      }),
      expect.anything(),
    );
  });

  it("maps the coin-declared memoType to the craftTransaction memo shape", async () => {
    const txWithTransferId = {
      amount: new BigNumber(2_500_000_000),
      fees: new BigNumber(100_000_000),
      recipient: "rRecipient",
      family: "family",
      memoType: "transferId",
      memoValue: "42",
    } as any;

    const signOperation = genericSignOperation("mainnet", "family")(mockSignerContext);
    await lastValueFrom(
      signOperation({ account, transaction: txWithTransferId, deviceId: "" }).pipe(toArray()),
    );

    expect(craftTransaction).toHaveBeenCalledTimes(1);
    expect(craftTransaction).toHaveBeenCalledWith(
      expect.anything(), // context (framework v6)
      expect.objectContaining({ memo: { type: "string", kind: "transferId", value: "42" } }),
      expect.anything(),
    );
  });

  it("signs the prepared amount on useAllAmount without recomputing it via validateIntent", async () => {
    const validateIntent = jest.fn();
    (getCoinModuleApi as jest.Mock).mockReturnValue({
      craftTransaction,
      craftTransactionData,
      getAccountInfo: jest.fn().mockResolvedValue("pubKey"),
      combine: jest.fn().mockResolvedValue("signedTx"),
      getNextSequence: jest.fn().mockResolvedValue(1n),
      validateIntent,
    });

    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);
    const observable = signOperation({
      account,
      transaction: { ...transaction, useAllAmount: true, amount: new BigNumber(100_000) },
      deviceId: "",
    });

    await lastValueFrom(observable.pipe(toArray()));

    expect(validateIntent).not.toHaveBeenCalled();
    expect(craftTransaction).toHaveBeenCalledTimes(1);
    expect(craftTransaction).toHaveBeenCalledWith(
      expect.anything(), // context (framework v6)
      expect.objectContaining({ amount: 100000n }),
      expect.anything(),
    );
  });

  it("hands the device signer whatever the family declares", async () => {
    const getDeviceSignOptions = jest
      .fn()
      .mockReturnValue({ familyOwnedSignOption: { id: "asset-1", ledgerSignature: "sig" } });
    (getBridgeApi as jest.Mock).mockResolvedValue({ getDeviceSignOptions });

    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);
    const observable = signOperation({ account, transaction, deviceId: "" });

    await lastValueFrom(observable.pipe(toArray()));

    expect(mockSigner.signTransaction).toHaveBeenCalledTimes(1);
    expect(mockSigner.signTransaction).toHaveBeenCalledWith(
      expect.any(String),
      expect.anything(),
      expect.objectContaining({ familyOwnedSignOption: { id: "asset-1", ledgerSignature: "sig" } }),
    );
    expect(mockSigner.getAddress).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ familyOwnedSignOption: { id: "asset-1", ledgerSignature: "sig" } }),
    );
  });

  it("asks the device for the public key by path only, without the account's derivationMode", async () => {
    const signOperation = genericSignOperation("mainnet", "tezos")(mockSignerContext);
    const observable = signOperation({
      account: { ...account, derivationMode: "tezosbip32-ed25519" },
      transaction,
      deviceId: "",
    });

    await lastValueFrom(observable.pipe(toArray()));

    expect(mockSigner.getAddress).toHaveBeenCalledWith(account.freshAddressPath, {});
  });

  it("keeps the account's derivationMode when the family declares one of its own", async () => {
    const getDeviceSignOptions = jest.fn().mockReturnValue({ derivationMode: "tezosSecp256k1" });
    (getBridgeApi as jest.Mock).mockResolvedValue({ getDeviceSignOptions });

    const signOperation = genericSignOperation("mainnet", "tezos")(mockSignerContext);
    const observable = signOperation({
      account: { ...account, derivationMode: "tezosbip32-ed25519" },
      transaction,
      deviceId: "",
    });

    await lastValueFrom(observable.pipe(toArray()));

    expect(mockSigner.signTransaction).toHaveBeenCalledTimes(1);
    expect(mockSigner.signTransaction).toHaveBeenCalledWith(
      expect.any(String),
      expect.anything(),
      expect.objectContaining({ derivationMode: "tezosbip32-ed25519" }),
    );
  });

  it("combines the signature with the payload the device signed, not the crafted one", async () => {
    const getDeviceSignOptions = jest.fn().mockImplementation(() => ({}));
    const applyDeviceSignResult = jest.fn().mockReturnValue("resignedTx");
    (getBridgeApi as jest.Mock).mockResolvedValue({ getDeviceSignOptions, applyDeviceSignResult });
    const combine = jest.fn().mockResolvedValue("signedTx");
    (getCoinModuleApi as jest.Mock).mockReturnValue({
      craftTransaction,
      craftTransactionData,
      combine,
      getNextSequence: jest.fn().mockResolvedValue(1n),
    });

    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);
    await lastValueFrom(signOperation({ account, transaction, deviceId: "" }).pipe(toArray()));

    expect(getDeviceSignOptions).toHaveBeenCalledTimes(1);
    expect(applyDeviceSignResult).toHaveBeenCalledWith(
      "unsignedTx",
      getDeviceSignOptions.mock.results[0].value,
    );
    expect(combine).toHaveBeenCalledWith(expect.anything(), "resignedTx", ["sig"], {
      pubkey: "pubKey",
    });
  });

  it("crafts from the family's own intent data", async () => {
    const buildIntentData = jest.fn().mockReturnValue({ type: "familyx" });
    (getBridgeApi as jest.Mock).mockResolvedValue({ buildIntentData });

    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);
    await lastValueFrom(signOperation({ account, transaction, deviceId: "" }).pipe(toArray()));

    expect(buildIntentData).toHaveBeenCalledTimes(1);
    expect(buildIntentData).toHaveBeenCalledWith(transaction);
    expect(craftTransaction).toHaveBeenCalledTimes(1);
    expect(craftTransaction).toHaveBeenCalledWith(
      expect.anything(), // context
      expect.objectContaining({ data: { type: "familyx" } }),
      expect.anything(),
    );
  });

  it("hands the family's optimistic-operation descriptor to buildOptimisticOperation", async () => {
    const describeOptimisticOperation = jest.fn();
    (getBridgeApi as jest.Mock).mockResolvedValue({ describeOptimisticOperation });

    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);
    await lastValueFrom(signOperation({ account, transaction, deviceId: "" }).pipe(toArray()));

    expect(buildOptimisticOperation).toHaveBeenCalledTimes(1);
    expect(buildOptimisticOperation).toHaveBeenCalledWith(
      account,
      transaction,
      expect.anything(),
      describeOptimisticOperation,
    );
  });

  it("throws FeeNotLoaded if fees are missing", async () => {
    const txWithoutFees = { ...transaction };
    delete txWithoutFees.fees;

    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);
    const observable = signOperation({ account, transaction: txWithoutFees, deviceId: "" });

    await expect(lastValueFrom(observable)).rejects.toThrow(FeeNotLoaded);
  });

  it("forwards an explicit fee-override marker to craftTransaction, and undefined on the auto path", async () => {
    // `transaction.fees` is the auto-resolved display fee, forwarded as customFees.value on every
    // send, so it cannot tell a coin module whether the user chose that number. Only a deliberate
    // override carries customFees.parameters.fees, and a module resolving a chain *ceiling* from the
    // fee bag has to prefer it over the estimate's own figures (TRON's TRC20 fee_limit).
    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);

    // Auto path: no override on the transaction → the module sees no fee marker.
    await lastValueFrom(signOperation({ account, transaction, deviceId: "" }).pipe(toArray()));
    const autoArgs = craftTransaction.mock.calls.at(-1);
    expect(autoArgs[2].customFees.parameters.fees).toBeUndefined();

    // Override path: the marker is forwarded verbatim (deeply converted to bigint).
    await lastValueFrom(
      signOperation({
        account,
        transaction: {
          ...transaction,
          customFees: { parameters: { fees: new BigNumber(30_000_000) } },
        },
        deviceId: "",
      }).pipe(toArray()),
    );
    const overrideArgs = craftTransaction.mock.calls.at(-1);
    expect(overrideArgs[2].customFees.parameters.fees).toBe(30_000_000n);

    // A deliberate 0 override survives the bigint conversion (bigNumberToBigIntDeep drops only undefined,
    // not 0), so it reaches the module as a real override and a 0 fee cap still reaches the chain
    // (VSD-5287/LIVE-36391) rather than falling back to the default ceiling.
    await lastValueFrom(
      signOperation({
        account,
        transaction: { ...transaction, customFees: { parameters: { fees: new BigNumber(0) } } },
        deviceId: "",
      }).pipe(toArray()),
    );
    const zeroOverrideArgs = craftTransaction.mock.calls.at(-1);
    expect(zeroOverrideArgs[2].customFees.parameters.fees).toBe(0n);
  });

  describe("NEAR: computeIntentType", () => {
    // NEAR maps "withdraw" → "finalize_unstake" via its bridgeApi.computeIntentType.
    // Verify the framework threads computeIntentType through to craftTransaction correctly.
    it('maps "withdraw" mode to "finalize_unstake" intent type via computeIntentType', async () => {
      const { computeIntentType } = await import("../../../families/near/bridge/api");
      (getBridgeApi as jest.Mock).mockResolvedValue({ computeIntentType });

      const nearAccount = {
        freshAddressPath: "44'/397'/0'/0'/0'",
        freshAddress: "nearTestAddress.testnet",
        address: "nearTestAddress.testnet",
        currency: { id: "near", name: "near", units: [{ name: "near", code: "NEAR" }] },
      } as any;

      const nearWithdrawTx = {
        amount: new BigNumber(100_000),
        fees: new BigNumber(500),
        recipient: "validator.poolv1.near",
        family: "near",
        mode: "withdraw",
      } as any;

      const signOperation = genericSignOperation("mainnet", "near")(mockSignerContext);
      await lastValueFrom(
        signOperation({ account: nearAccount, transaction: nearWithdrawTx, deviceId: "" }).pipe(
          toArray(),
        ),
      );

      expect(craftTransaction).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ type: "finalize_unstake" }),
        expect.anything(),
      );
    });
  });

  it("forwards the last estimation's feeParameters to an opted-in family, framework fields winning", async () => {
    // LIVE-36865: `getTransactionStatus` already hands the family its own fee breakdown, so without
    // this `validateIntent` and `craftTransaction` see different `parameters` for one transaction.
    // TRON needs it on the craft path too: its TRC20 `fee_limit` is a ceiling, and `value` is a fee
    // that reads 0 once the account's energy covers the transfer.
    (getBridgeApi as jest.Mock).mockResolvedValue({ forwardsFeeParametersToCraft: true });
    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);

    await lastValueFrom(
      signOperation({
        account,
        transaction: {
          ...transaction,
          feeParameters: { feeLimit: "50000000", energyRequired: "31895", gasLimit: "999999" },
        },
        deviceId: "",
      }).pipe(toArray()),
    );

    const { parameters } = craftTransaction.mock.calls.at(-1)[2].customFees;
    expect(parameters.feeLimit).toBe("50000000");
    expect(parameters.energyRequired).toBe("31895");
    // Spread first, so a key the framework owns is not shadowed by a stale estimation figure.
    expect(parameters.gasLimit).not.toBe("999999");
  });

  it("withholds feeParameters from a family that has not opted in", async () => {
    // The opt-in exists so this bag cannot change crafting for a family that never asked for it: a
    // module reading a key its own estimation emits would shift behaviour with no type error.
    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);

    await lastValueFrom(
      signOperation({
        account,
        transaction: { ...transaction, feeParameters: { feeLimit: "50000000" } },
        deviceId: "",
      }).pipe(toArray()),
    );

    const { parameters } = craftTransaction.mock.calls.at(-1)[2].customFees;
    expect(parameters.feeLimit).toBeUndefined();
  });

  it("hands the sponsoring context to craftTransaction so a sponsored send is crafted as sponsored", async () => {
    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);

    await lastValueFrom(
      signOperation({
        account,
        transaction: { ...transaction, sponsored: true },
        deviceId: "",
      }).pipe(toArray()),
    );

    expect(craftTransaction).toHaveBeenCalledTimes(1);
    expect(craftTransaction.mock.calls[0][2].customFees.parameters.sponsored).toBe(true);
  });

  it("leaves the sponsored key out of the craft parameters when the transaction carries no sponsoring context", async () => {
    const signOperation = genericSignOperation("mainnet", "xrp")(mockSignerContext);

    await lastValueFrom(signOperation({ account, transaction, deviceId: "" }).pipe(toArray()));

    expect(craftTransaction).toHaveBeenCalledTimes(1);
    expect("sponsored" in craftTransaction.mock.calls[0][2].customFees.parameters).toBe(false);
  });

  describe("the transfer of a paid rent", () => {
    const mockAdmit = jest.mocked(admitTransferToSign);
    const sign = () =>
      genericSignOperation("mainnet", "local")(mockSignerContext)({
        account,
        transaction: { ...transaction, sponsoredPaymentTxId: "txA" },
        deviceId: "",
      });

    it("is checked as crafted before the device is asked, and keeps what it burns", async () => {
      (buildOptimisticOperation as jest.Mock).mockReturnValue({
        id: "mock-op",
        transactionRaw: { family: "tron" },
      });
      mockAdmit.mockImplementation(async () => {
        expect(mockSigner.signTransaction).not.toHaveBeenCalled();
        return 345_000n;
      });

      const events = await lastValueFrom(sign().pipe(toArray()));

      expect(mockAdmit).toHaveBeenCalledWith(account, "local", "txA", "unsignedTx");
      expect(events.at(-1)).toMatchObject({
        type: "signed",
        signedOperation: { operation: { transactionRaw: { sponsoredBurn: "345000" } } },
      });
    });

    it("never reaches the device when it can't be sent", async () => {
      const blocked = new Error("blocked");
      mockAdmit.mockRejectedValue(blocked);
      const events: unknown[] = [];

      await expect(lastValueFrom(sign().pipe(tap(event => events.push(event))))).rejects.toBe(
        blocked,
      );

      expect(events).toEqual([]);
      expect(mockSigner.signTransaction).not.toHaveBeenCalled();
    });

    it("never reaches the device once the user left during the check", async () => {
      let admit: (burn: bigint) => void = () => {};
      mockAdmit.mockReturnValue(new Promise(resolve => (admit = resolve)));
      const next = jest.fn();
      const subscription = sign().subscribe(next);
      await new Promise(setImmediate);
      expect(mockAdmit).toHaveBeenCalledTimes(1);

      subscription.unsubscribe();
      admit(0n);
      await new Promise(setImmediate);

      expect(next).not.toHaveBeenCalled();
      expect(mockSigner.signTransaction).not.toHaveBeenCalled();
    });

    it("is refused rather than signed unchecked when its payment is unknown", async () => {
      mockAdmit.mockRejectedValue(new Error("blocked"));

      await expect(
        lastValueFrom(
          genericSignOperation("mainnet", "local")(mockSignerContext)({
            account,
            transaction: { ...transaction, sponsoredPaymentTxId: "" },
            deviceId: "",
          }),
        ),
      ).rejects.toThrow("blocked");

      expect(mockAdmit).toHaveBeenCalledWith(account, "local", "", "unsignedTx");
    });

    it("isn't checked for any other transaction", async () => {
      await lastValueFrom(
        genericSignOperation("mainnet", "xrp")(mockSignerContext)({
          account,
          transaction,
          deviceId: "",
        }),
      );

      expect(mockAdmit).not.toHaveBeenCalled();
    });
  });

  describe("cosmos", () => {
    const cosmosTransaction = {
      amount: new BigNumber(1_000_000),
      fees: new BigNumber(5_000),
      recipient: "cosmos1recipient",
      family: "cosmos",
      mode: "send",
    } as any;

    const cosmosAccountFor = (currencyId: string, path: string) =>
      ({
        freshAddressPath: path,
        freshAddress: "cosmos1sender",
        address: "cosmos1sender",
        currency: getCryptoCurrencyById(currencyId),
      }) as any;

    it.each([
      ["cosmos", "44'/118'/0'/0/0", "cosmos"],
      ["injective", "44'/60'/0'/0/0", "inj"],
    ])("hands the %s chain's hrp and sign prefix to the device signer", async (id, path, hrp) => {
      (getBridgeApi as jest.Mock).mockResolvedValue({ getDeviceSignOptions });

      const signOperation = genericSignOperation("mainnet", "cosmos")(mockSignerContext);
      await lastValueFrom(
        signOperation({
          account: cosmosAccountFor(id, path),
          transaction: cosmosTransaction,
          deviceId: "",
        }).pipe(toArray()),
      );

      expect(mockSigner.getAddress).toHaveBeenCalledWith(
        path,
        expect.objectContaining({ hrp, signWithPrefix: true }),
      );
      expect(mockSigner.signTransaction).toHaveBeenCalledWith(
        path,
        "unsignedTx",
        expect.objectContaining({ hrp, signWithPrefix: true }),
      );
    });

    describe("device refusal", () => {
      const PATH = "44'/118'/0'/0/0";
      const mockDeviceSign = jest.fn();
      const mockDeviceGetAddress = jest.fn();

      beforeEach(() => {
        mockDeviceGetAddress.mockReset().mockResolvedValue({
          address: "cosmos1sender",
          publicKey: `02${"11".repeat(32)}`,
        });
        (LegacySignerCosmos as jest.Mock).mockImplementation(() => ({
          getAddress: mockDeviceGetAddress,
          sign: mockDeviceSign,
        }));
        // The framework's own signer is the family's real adapter over the mocked device app.
        const cosmosSigner = createCosmosSigner({} as any);
        mockSignerContext.mockImplementation(async (_deviceId, cb) => cb(cosmosSigner));
        craftTransaction.mockResolvedValue({
          transaction: JSON.stringify({ signable: Buffer.from("signable").toString("base64") }),
        });
        (getBridgeApi as jest.Mock).mockResolvedValue({ getDeviceSignOptions });
      });

      it("reads the public key without asking the user to confirm the address on the device", async () => {
        mockDeviceSign.mockResolvedValue({
          signature: null,
          return_code: RETURN_CODES.REFUSED_OPERATION,
        });

        const signOperation = genericSignOperation("mainnet", "cosmos")(mockSignerContext);
        await lastValueFrom(
          signOperation({
            account: cosmosAccountFor("cosmos", PATH),
            transaction: cosmosTransaction,
            deviceId: "",
          }),
        ).catch(() => undefined);

        expect(mockDeviceGetAddress).toHaveBeenCalledTimes(1);
        expect(mockDeviceGetAddress).toHaveBeenCalledWith(PATH, "cosmos", false);
      });

      it.each([
        ["refused on the device", RETURN_CODES.REFUSED_OPERATION, UserRefusedOnDevice],
        ["rejected for lack of expert mode", RETURN_CODES.EXPERT_MODE_REQUIRED, ExpertModeRequired],
      ])("surfaces a signature %s as its typed error", async (_label, return_code, ErrorClass) => {
        mockDeviceSign.mockResolvedValue({ signature: null, return_code });

        const signOperation = genericSignOperation("mainnet", "cosmos")(mockSignerContext);
        const events: unknown[] = [];
        const observable = signOperation({
          account: cosmosAccountFor("cosmos", PATH),
          transaction: cosmosTransaction,
          deviceId: "",
        });

        await expect(
          lastValueFrom(observable.pipe(tap(e => events.push(e)))),
        ).rejects.toBeInstanceOf(ErrorClass);
        expect(events).toEqual([{ type: "device-signature-requested" }]);
        expect(mockDeviceSign).toHaveBeenCalledWith(
          [44, 118, 0, 0, 0],
          Buffer.from("signable"),
          "cosmos",
        );
      });
    });
  });
});
