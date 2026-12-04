import { useCallback, useState } from "react";
import BigNumber from "bignumber.js";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { Account } from "@ledgerhq/types-live";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import { formatCurrencyUnit, parseCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { MAX_TRUST_LIMIT, isMaxTrustLimit } from "@ledgerhq/live-common/families/xrp/logicPublic";
import {
  getLimitError,
  isLimitBelowBalance,
  makeChangeTrustTransaction,
} from "@ledgerhq/live-common/families/xrp/tokens";
import type { Transaction } from "@ledgerhq/live-common/families/xrp/types";
import { useLocale, useTranslation } from "~/context/Locale";

type Props = Readonly<{
  account: Account;
  token: TokenCurrency;
  limit: string;
  balance?: BigNumber;
  onConfirm: (limit: BigNumber) => void;
}>;

// Typing after the label keeps what follows it, deleting into the label clears it,
// and a replacement of the whole text keeps all of it
function removeMaximumText(text: string, maximumText: string) {
  if (text.startsWith(maximumText)) return text.slice(maximumText.length);

  return maximumText.startsWith(text) ? "" : text;
}

// The decimal-pad keyboard follows the phone region: either "," or "." is the decimal point.
// Several separators mean a grouped number such as "1,234,567", and any other character a
// notation such as "1e3" or "-5": neither has a safe reading.
function toLimitText(text: string, magnitude: number) {
  if (/[^\d.,]/.test(text)) return undefined;

  const parts = text.replaceAll(",", ".").split(".");
  if (parts.length > 2) return undefined;

  const [integer = "", fraction] = parts;
  // Far longer than the maximum, the limit overflows the BigInt of the transaction intent
  const maxIntegerDigits = MAX_TRUST_LIMIT.shiftedBy(-magnitude).toFixed(0).length + 1;
  if (integer.length > maxIntegerDigits) return undefined;
  if (fraction === undefined || magnitude === 0) return integer;

  return `${integer}.${fraction.slice(0, magnitude)}`;
}

export function useBalanceLimitViewModel(props: Props) {
  const { account, token, limit: initialLimitText, balance, onConfirm } = props;
  const { t, i18n } = useTranslation();
  const { locale } = useLocale();

  const unit = token.units[0];
  const maximumText = t("xrp.tokenSettings.maximum");
  const initialLimit = new BigNumber(initialLimitText);

  const [isMaximum, setIsMaximum] = useState(() => isMaxTrustLimit(initialLimit));
  const [limitText, setLimitText] = useState(() =>
    isMaximum ? "" : initialLimit.shiftedBy(-unit.magnitude).toFixed(),
  );

  const bridge = useAccountBridge<Transaction>(account);
  const bridgeTransaction = useBridgeTransaction<Transaction>(bridge, () => {
    return {
      account,
      transaction: makeChangeTrustTransaction(bridge, account, {
        token,
        limit: initialLimit,
        noRipple: true,
      }),
    };
  });
  const { status, bridgePending, bridgeError, updateTransaction } = bridgeTransaction;

  const updateTransactionLimit = useCallback(
    (value: BigNumber) => {
      updateTransaction(tx => bridge.updateTransaction(tx, { amount: value }));
    },
    [bridge, updateTransaction],
  );

  const onChangeLimitText = useCallback(
    (text: string) => {
      const typedText = isMaximum ? removeMaximumText(text, maximumText) : text;
      const nextLimitText = toLimitText(typedText, unit.magnitude);
      if (nextLimitText === undefined) return;

      setIsMaximum(false);
      setLimitText(nextLimitText);
      updateTransactionLimit(parseCurrencyUnit(unit, nextLimitText));
    },
    [isMaximum, maximumText, updateTransactionLimit, unit],
  );

  const onSetMaximum = useCallback(() => {
    setIsMaximum(true);
    setLimitText("");
    updateTransactionLimit(MAX_TRUST_LIMIT);
  }, [updateTransactionLimit]);

  const limit = isMaximum ? MAX_TRUST_LIMIT : parseCurrencyUnit(unit, limitText);
  const onConfirmLimit = useCallback(() => onConfirm(limit), [limit, onConfirm]);

  const isLimitEmpty = !isMaximum && limitText === "";
  const isLimitPositive = limit.gt(0);
  const isLimitChecked = !isLimitEmpty && !bridgePending;
  // A failed check keeps `bridgePending` on while the bridge retries it
  const limitError = bridgeError ?? (isLimitChecked ? getLimitError(status) : undefined);
  const heldBalance = balance && isLimitBelowBalance(limit, balance) ? balance : undefined;

  const errorValues = limitError ? { ...limitError, message: limitError.message } : undefined;
  const errorTitleKey = `errors.${limitError?.name}.title`;
  const errorDescriptionKey = `errors.${limitError?.name}.description`;

  const errorText = limitError
    ? t(i18n.exists(errorTitleKey) ? errorTitleKey : "errors.generic.title", errorValues)
    : undefined;

  const errorDescription =
    limitError && i18n.exists(errorDescriptionKey)
      ? t(errorDescriptionKey, errorValues)
      : undefined;

  const warningText = (() => {
    if (limitError || !heldBalance) return undefined;

    return t("xrp.tokenSettings.limitBelowBalance", {
      balance: formatCurrencyUnit(unit, heldBalance, {
        showCode: true,
        locale,
        disableRounding: true,
      }),
    });
  })();

  return {
    token,
    isMaximum,
    onChangeLimitText,
    onSetMaximum,
    errorText,
    errorDescription,
    warningText,
    onConfirm: onConfirmLimit,
    inputText: isMaximum ? maximumText : limitText,
    isConfirmLoading: bridgePending && !bridgeError,
    isConfirmDisabled: !isLimitPositive || Boolean(limitError) || bridgePending,
  };
}
