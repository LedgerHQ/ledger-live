import React from "react";
import type { CryptoCurrencyId } from "@domain/entity-currency-crypto";

export type AddAccountPocCurrency = {
  readonly id: CryptoCurrencyId;
  readonly name: string;
};

export type AddAccountPocViewProps = {
  readonly currencies: readonly AddAccountPocCurrency[];
  readonly currencyId?: CryptoCurrencyId;
  readonly addedCount?: number;
  readonly onCurrency: (currencyId: CryptoCurrencyId) => void;
  readonly onLeave: () => void;
  readonly flow: React.ReactNode;
};

export function AddAccountPocView({
  currencies,
  currencyId,
  addedCount,
  onCurrency,
  onLeave,
  flow,
}: AddAccountPocViewProps) {
  return (
    <div className="flex flex-col gap-16 p-16" data-testid="add-account-poc">
      <label className="flex flex-col gap-8">
        Currency
        <select
          data-testid="add-account-poc-currency"
          value={currencyId ?? ""}
          onChange={event => {
            const value = event.target.value;
            if (value) onCurrency(value as CryptoCurrencyId);
            else onLeave();
          }}
        >
          <option value="">Choose a currency</option>
          {currencies.map(currency => (
            <option key={currency.id} value={currency.id}>
              {currency.name}
            </option>
          ))}
        </select>
      </label>
      {addedCount !== undefined ? (
        <p data-testid="add-account-poc-added">Added {addedCount}</p>
      ) : null}
      {currencyId ? (
        <button type="button" data-testid="add-account-poc-leave" onClick={onLeave}>
          Leave
        </button>
      ) : null}
      {flow}
    </div>
  );
}
