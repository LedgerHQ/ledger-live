import { UserRefusedAddress } from "@ledgerhq/ledger-wallet-framework/errors";
import { log } from "@ledgerhq/logs";
import invariant from "invariant";
import { useCallback, useEffect, useRef, useState } from "react";
import { firstValueFrom, from, Observable } from "rxjs";
import { Account, AnyMessage } from "@ledgerhq/types-live";
import { loadSetupForFamily } from "../../coin-modules/registry";
import type { AppRequest, AppState } from "../actions/app";
import { createAction as createAppAction } from "../actions/app";
import type { Device } from "../actions/types";
import type { ConnectAppEvent, Input as ConnectAppInput } from "../connectApp";
import { withDevice } from "../deviceAccess";
import type { SignMessage, Result } from "./types";
import { decodeAccountId } from "../../account";
import { BinaryMessageNotSupported } from "../../errors";

const isLosslessUtf8 = (hex: string): boolean => {
  const bytes = Buffer.from(hex, "hex");
  return Buffer.from(bytes.toString()).equals(bytes);
};

export const prepareMessageToSign = async (
  account: Account,
  message: string,
  path?: string,
): Promise<AnyMessage> => {
  const setup = await loadSetupForFamily(account.currency.family);

  if (!setup.messageSigner) {
    throw new Error("Crypto does not support signMessage");
  }

  if (!isLosslessUtf8(message)) {
    if (!setup.messageSigner.prepareBinaryMessageToSign) {
      throw new BinaryMessageNotSupported(
        `Message is not valid UTF-8 and is not supported by ${account.currency.family}`,
      );
    }
    return setup.messageSigner.prepareBinaryMessageToSign({ account, messageHex: message });
  }

  const utf8Message = Buffer.from(message, "hex").toString();

  if (setup.messageSigner.prepareMessageToSign) {
    return setup.messageSigner.prepareMessageToSign({ account, message: utf8Message });
  }

  // Default implementation
  return path ? { message: utf8Message, path } : { message: utf8Message };
};

const signMessage: SignMessage = async (transport, account, opts) => {
  const { currency } = account;
  const setup = await loadSetupForFamily(currency.family);
  const signMessage = setup.messageSigner?.signMessage;
  invariant(signMessage, `signMessage is not implemented for ${currency.id}`);
  return signMessage(transport, account, opts)
    .then(result => {
      const path = "path" in opts && opts.path ? opts.path : account.freshAddressPath;
      log("hw", `signMessage ${currency.id} on ${path} with message [${opts.message}]`, result);
      return result;
    })
    .catch(e => {
      const path = "path" in opts && opts.path ? opts.path : account.freshAddressPath;
      log("hw", `signMessage ${currency.id} on ${path} FAILED ${String(e)}`);

      if (e && e.name === "TransportStatusError") {
        if (e.statusCode === 0x6985 || e.statusCode === 0x5501) {
          throw new UserRefusedAddress();
        }
      }

      throw e;
    });
};

type BaseState = {
  signMessageRequested: AnyMessage | null | undefined;
  signMessageError: Error | null | undefined;
  signMessageResult: string | null | undefined;
};

export type State = AppState & BaseState;
export type Request = AppRequest & {
  message: AnyMessage;
};

export type Input = {
  request: Request;
  deviceId: string;
};

export const signMessageExec = ({ request, deviceId }: Input): Observable<Result> => {
  if (!request.account) {
    throw new Error("account is required");
  }

  const { type } = decodeAccountId(request.account.id);
  if (type === "mock") {
    return from(
      Promise.resolve({
        signature: "mockedSignature",
      }),
    );
  }

  const result: Observable<Result> = withDevice(deviceId)(transport =>
    from(signMessage(transport, request.account!, request.message)),
  );
  return result;
};

const initialState: BaseState = {
  signMessageRequested: null,
  signMessageError: null,
  signMessageResult: null,
};

export const createAction = (
  connectAppExec: (connectAppInput: ConnectAppInput) => Observable<ConnectAppEvent>,
  signMessage: (input: Input) => Observable<Result> = signMessageExec,
) => {
  const useHook = (reduxDevice: Device | null | undefined, request: Request): State => {
    const appState: AppState = createAppAction(connectAppExec).useHook(reduxDevice, {
      appName: request.appName,
      dependencies: request.dependencies,
      account: request.account,
    });
    const { device, opened, inWrongDeviceForAccount, error } = appState;
    const [state, setState] = useState<BaseState>({
      ...initialState,
      signMessageRequested: request.message,
    });
    const signedFired = useRef<boolean | undefined>(undefined);

    const sign = useCallback(async () => {
      let result;

      if (!device) {
        setState({
          ...initialState,
          signMessageError: new Error("no Device"),
        });
        return;
      }

      try {
        result = await firstValueFrom(
          signMessage({
            request,
            deviceId: device.deviceId,
          }),
        );
      } catch (e: any) {
        if (e.name === "UserRefusedAddress") {
          e.name = "UserRefusedOnDevice";
          e.message = "UserRefusedOnDevice";
        }

        return setState({ ...initialState, signMessageError: e });
      }

      setState({ ...initialState, signMessageResult: result?.signature });
    }, [device, request]);

    useEffect(() => {
      if (!device || !opened || inWrongDeviceForAccount || error) {
        return;
      }

      if (state.signMessageRequested && !signedFired.current) {
        signedFired.current = true;
        sign();
      }
    }, [device, opened, inWrongDeviceForAccount, error, sign, state.signMessageRequested]);
    return { ...appState, ...state };
  };

  return {
    useHook,
    mapResult: (state: State) => ({
      signature: state.signMessageResult,
      error: state.signMessageError,
    }),
  };
};
export default signMessage;
