import { concatMap, defer, from, lastValueFrom, Observable, throwError } from "rxjs";
import {
  GetAddressDAError,
  SignerEth,
  SignerEthBuilder,
  SignPersonalMessageDAError,
  SignTransactionDAError,
  SignTypedDataDAError,
  SignTransactionDAStep,
  SignTypedDataDAStateStep,
  Signature,
} from "@ledgerhq/device-signer-kit-ethereum";
import {
  DeviceActionState,
  DeviceActionStatus,
  DeviceManagementKit,
  hexaStringToBuffer,
} from "@ledgerhq/device-management-kit";
import { ContextModuleBuilder, ContextModuleChainID } from "@ledgerhq/context-module";
import { EIP712Message } from "@ledgerhq/types-live";
import { getEnv } from "@ledgerhq/live-env";
import { EthAppPleaseEnableContractData, EthAppTransactionSigningFailed } from "./errors";
import { readBlindSigningEnabled } from "./readBlindSigningEnabled";
import { LockedDeviceError, UserRefusedOnDevice } from "@ledgerhq/hw-transport/errors";
import type { EvmAddress, EvmSigner, EvmSignerEvent } from "./types";
import type { LoadConfig, ResolutionConfig } from "@ledgerhq/hw-app-eth/services/types";
import { buildDefaultHttpSignReporter, liveBlindSigningReporter } from "@ledgerhq/live-dmk-shared";
import { evmAddressBookProvider } from "./addressBook/evmAddressBookProvider";

function describeBlindSigning(blindSigningEnabled: boolean | undefined): string {
  if (blindSigningEnabled === undefined) return "unknown";
  return blindSigningEnabled ? "on" : "off";
}

export type DAError =
  | GetAddressDAError
  | SignTypedDataDAError
  | SignTransactionDAError
  | SignPersonalMessageDAError;

export class DmkSignerEth implements EvmSigner {
  /**
   * CAL-wired {@link SignerEth}. Exposed as readonly so device-intent
   * jobs can reuse the step-event observables without rebuilding a bare
   * SignerEth (which would skip CAL and force blind signing).
   */
  readonly signer: SignerEth;
  constructor(
    readonly dmk: DeviceManagementKit,
    readonly sessionId: string,
  ) {
    const originToken = "1e55ba3959f4543af24809d9066a2120bd2ac9246e626e26a1ff77eb109ca0e5"; // gitleaks:allow
    liveBlindSigningReporter.setInner(
      buildDefaultHttpSignReporter(originToken, ContextModuleChainID.Ethereum, "ledger-wallet"),
    );
    liveBlindSigningReporter.setContext({ sessionId });
    const calUrl = getEnv("CAL_SERVICE_URL");
    const calMode = calUrl.includes("ledger-test") || calUrl.includes(".stg.") ? "test" : "prod";
    const contextModule = new ContextModuleBuilder({ originToken })
      .setAppSource("ledger-wallet")
      .setSignReporter(liveBlindSigningReporter)
      .setChain(ContextModuleChainID.Ethereum)
      .setCalConfig({ url: `${calUrl}/v1`, mode: calMode, branch: "main" })
      .build();
    const builder = new SignerEthBuilder({
      dmk,
      sessionId,
      originToken,
    }).withContextModule(contextModule);

    // Snapshot the address book for this signer's lifetime, so the recipient
    // and the signing account are matched against the same contacts.
    const addressBook = evmAddressBookProvider.getAddressBook();
    if (addressBook !== undefined) {
      builder.withAddressBook(addressBook);
    }

    this.signer = builder.build();
  }

  private _mapError<E extends DAError>(error: E): Error {
    if (!("errorCode" in error)) {
      return new Error(error._tag);
    }

    switch (error.errorCode) {
      case "5515":
        return new LockedDeviceError();
      case "6985":
        return new UserRefusedOnDevice();
      case "6a80":
        return new EthAppPleaseEnableContractData(
          "Please enable Blind signing or Contract data in the Ethereum app Settings",
          error,
        );
      default:
        return new Error(error._tag);
    }
  }

  private _failSignTransaction(
    error: SignTransactionDAError,
    signingReached: boolean,
  ): Observable<never> {
    const isDataRejection = "errorCode" in error && error.errorCode === "6a80";
    if (!isDataRejection) {
      return throwError(() => this._mapError<SignTransactionDAError>(error));
    }
    if (!signingReached) {
      return throwError(() => this._mapDataRejection(error, undefined));
    }
    return from(readBlindSigningEnabled(this.dmk, this.sessionId)).pipe(
      concatMap(blindSigningEnabled =>
        throwError(() => this._mapDataRejection(error, blindSigningEnabled)),
      ),
    );
  }

  private _mapDataRejection(
    error: SignTransactionDAError,
    blindSigningEnabled: boolean | undefined,
  ): Error {
    const diagnostics = `(code: 0x6a80, blind signing: ${describeBlindSigning(blindSigningEnabled)})`;
    if (blindSigningEnabled === false) {
      return new EthAppPleaseEnableContractData(
        `Please enable Blind signing or Contract data in the Ethereum app Settings ${diagnostics}`,
        error,
      );
    }
    return new EthAppTransactionSigningFailed(
      `The Ethereum app couldn't sign this transaction ${diagnostics}`,
      { statusWord: 0x6a80, blindSigningEnabled, cause: error },
    );
  }

  private _mapResult<T, E extends DAError>(actionState: DeviceActionState<T, E, unknown>): T {
    switch (actionState.status) {
      case DeviceActionStatus.Completed: {
        return actionState.output;
      }
      case DeviceActionStatus.Error: {
        throw this._mapError<E>(actionState.error);
      }
      case DeviceActionStatus.NotStarted:
      case DeviceActionStatus.Pending:
      case DeviceActionStatus.Stopped:
      default: {
        throw new Error("Unknown device action status");
      }
    }
  }

  private _formatSignature(signature: Signature) {
    return {
      r: signature.r.slice(2),
      s: signature.s.slice(2),
      v: signature.v,
    };
  }

  signPersonalMessage(path: string, messageHex: string): Observable<EvmSignerEvent> {
    const buffer = hexaStringToBuffer(messageHex);

    if (!buffer) {
      throw new Error("Invalid message");
    }

    return new Observable(observer => {
      observer.next({ type: "signer.evm.signing" });
      this.signer.signMessage(path, buffer, { skipOpenApp: true }).observable.subscribe({
        next: result => {
          if (result.status === DeviceActionStatus.Error) {
            observer.error(this._mapError<SignPersonalMessageDAError>(result.error));
          } else if (result.status === DeviceActionStatus.Completed) {
            observer.next({
              type: "signer.evm.signed",
              value: this._formatSignature(result.output),
            });
          }
        },
        error: error => observer.error(error),
        complete: () => observer.complete(),
      });
    });
  }

  async getAddress(
    path: string,
    boolDisplay?: boolean,
    boolChaincode?: boolean,
    chainId?: string,
  ): Promise<EvmAddress> {
    let parsedChainId: number | undefined;
    if (chainId !== undefined) {
      const numericChainId = Number(chainId);
      parsedChainId =
        !Number.isFinite(numericChainId) || !Number.isInteger(numericChainId) || numericChainId <= 0
          ? undefined
          : numericChainId;
    }

    const result = this._mapResult(
      await lastValueFrom(
        this.signer.getAddress(path, {
          checkOnDevice: boolDisplay,
          returnChainCode: boolChaincode,
          skipOpenApp: true,
          chainId: parsedChainId,
        }).observable,
      ),
    );

    return {
      publicKey: result.publicKey,
      address: result.address,
      chainCode: result.chainCode,
    };
  }
  signTransaction(
    path: string,
    rawTxHex: string,
    _resolution?: ResolutionConfig,
  ): Observable<EvmSignerEvent> {
    const buffer = hexaStringToBuffer(rawTxHex);

    if (!buffer) {
      throw new Error("Invalid transaction");
    }

    return defer(() => {
      let signingReached = false;
      return this.signer
        .signTransaction(path, buffer, {
          skipOpenApp: true,
        })
        .observable.pipe(
          concatMap((result): Observable<EvmSignerEvent> => {
            if (result.status === DeviceActionStatus.Error) {
              return this._failSignTransaction(result.error, signingReached);
            }
            const events: EvmSignerEvent[] = [];
            if (result.status === DeviceActionStatus.Pending) {
              if (result.intermediateValue.step === SignTransactionDAStep.SIGN_TRANSACTION) {
                signingReached = true;
                events.push({ type: "signer.evm.signing" });
              }
              if (result.intermediateValue.step === SignTransactionDAStep.BUILD_CONTEXTS) {
                events.push({ type: "signer.evm.loading-context" });
              }
              if (result.intermediateValue.step === SignTransactionDAStep.WEB3_CHECKS_OPT_IN) {
                events.push({ type: "signer.evm.transaction-checks-opt-in-triggered" });
              }
              if (
                result.intermediateValue.step === SignTransactionDAStep.WEB3_CHECKS_OPT_IN_RESULT &&
                result.intermediateValue.result === true
              ) {
                events.push({ type: "signer.evm.transaction-checks-opt-in" });
              }
              if (
                result.intermediateValue.step === SignTransactionDAStep.WEB3_CHECKS_OPT_IN_RESULT &&
                result.intermediateValue.result === false
              ) {
                events.push({ type: "signer.evm.transaction-checks-opt-out" });
              }
            } else if (result.status === DeviceActionStatus.Completed) {
              events.push({
                type: "signer.evm.signed",
                value: this._formatSignature(result.output),
              });
            }
            return from(events);
          }),
        );
    });
  }

  signEIP712Message(
    path: string,
    jsonMessage: EIP712Message,
    _fullImplem?: boolean,
  ): Observable<EvmSignerEvent> {
    return new Observable(observer => {
      this.signer.signTypedData(path, jsonMessage, { skipOpenApp: true }).observable.subscribe({
        next: result => {
          if (result.status === DeviceActionStatus.Error) {
            observer.error(this._mapError<SignTypedDataDAError>(result.error));
          }
          if (result.status === DeviceActionStatus.Pending) {
            if (
              result.intermediateValue.step === SignTypedDataDAStateStep.SIGN_TYPED_DATA ||
              result.intermediateValue.step === SignTypedDataDAStateStep.SIGN_TYPED_DATA_LEGACY
            ) {
              observer.next({ type: "signer.evm.signing" });
            }
            if (result.intermediateValue.step === SignTypedDataDAStateStep.BUILD_CONTEXT) {
              observer.next({ type: "signer.evm.loading-context" });
            }
          } else if (result.status === DeviceActionStatus.Completed) {
            observer.next({
              type: "signer.evm.signed",
              value: this._formatSignature(result.output),
            });
          }
        },
        error: error => observer.error(error),
        complete: () => observer.complete(),
      });
    });
  }

  setLoadConfig(_config: LoadConfig) {
    // not implemented
  }

  clearSignTransaction(
    path: string,
    rawTxHex: string,
    resolutionConfig: ResolutionConfig,
    _throwOnError: boolean,
  ) {
    return this.signTransaction(path, rawTxHex, resolutionConfig);
  }

  signEIP712HashedMessage(
    _path: string,
    _domainSeparatorHex: string,
    _hashStructMessageHex: string,
  ): Observable<EvmSignerEvent> {
    throw new Error("Method not implemented.");
  }
}
