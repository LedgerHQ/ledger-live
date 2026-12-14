import type { CryptoCurrency } from "@domain/entity-currency-crypto";

export const ADD_ACCOUNT_OPERATION = "add_account";

export type AddAccountTransport = "usb" | "ble";

export type AddAccountDevice = {
  readonly modelId?: string;
  readonly transport?: AddAccountTransport;
  readonly inline?: boolean;
};

export type AddAccountStartInput = {
  readonly currency: CryptoCurrency;
  readonly sourceFlow: string;
  readonly isToken?: boolean;
  readonly device?: AddAccountDevice;
  readonly attempt: number;
};

export function addAccountStartAttributes({
  currency,
  sourceFlow,
  isToken = false,
  device,
  attempt,
}: AddAccountStartInput): Record<string, string | number | boolean | undefined> {
  return {
    currency_id: currency.id,
    currency_family: currency.family,
    is_token: isToken,
    device_model_id: device?.modelId,
    transport: device?.transport,
    inline: device?.inline,
    source: sourceFlow,
    context: sourceFlow,
    attempt,
  };
}
