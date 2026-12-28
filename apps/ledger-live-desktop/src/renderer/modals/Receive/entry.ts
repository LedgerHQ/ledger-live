import { openAssetAndAccountDialog } from "LLD/features/ModularDialog/hooks/useOpenAssetAndAccount";
import type { Dispatch } from "redux";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import { findReceiveAccountEntry } from "@features/flow-receive";
import { accountSelector } from "~/renderer/reducers/accounts";
import type { State } from "~/renderer/reducers";
import type { OpenReceiveFlowData } from "LLD/features/Receive/openReceiveFlow";
import { openModal } from "~/renderer/actions/modals";
import type { ModalData } from "~/renderer/modals/types";

type ModalInput = NonNullable<ModalData["MODAL_RECEIVE"]>;
export type ReceiveEntryInput = ModalInput & {
  legacyAccount?: { account: AccountLike; parentAccount?: Account | null };
};

export type ReceiveChoice = {
  accountId: string;
  assetId: CryptoOrTokenCurrencyId;
  networkId: string;
  openLegacy: (data: Omit<ModalInput, "account" | "parentAccount">) => ReturnType<typeof openModal>;
};

function receiveChoiceFromPicker(
  account: AccountLike,
  parentAccount?: Account | null,
): ReceiveChoice {
  const asset = getAccountCurrency(account);
  return {
    accountId: account.type === "Account" ? account.id : account.parentId,
    assetId: asset.id,
    networkId: account.type === "Account" ? account.currency.id : account.token.parentCurrencyId,
    openLegacy: data => openModal("MODAL_RECEIVE", { ...data, account, parentAccount }),
  };
}

type FallbackOptions = { withReceiveOptions?: boolean; fromPicker?: boolean };
export type ReceiveEntry = {
  selected?: ReceiveChoice;
  openLegacy: (choice?: ReceiveChoice, options?: FallbackOptions) => ReturnType<typeof openModal>;
};

export function receiveEntryFromModal({
  currencyIds,
  legacyAccount,
  ...data
}: ReceiveEntryInput): ReceiveEntry {
  const selected = data.account && receiveChoiceFromPicker(data.account, data.parentAccount);
  return {
    selected: selected || undefined,
    openLegacy(choice, options) {
      const params = {
        ...data,
        ...(options?.withReceiveOptions && { currencyIds }),
        ...(options?.fromPicker && { receiveTokenMode: false }),
      };
      return choice
        ? choice.openLegacy(params)
        : openModal("MODAL_RECEIVE", { ...params, ...legacyAccount });
    },
  };
}

export function pickReceiveAccount(
  options: Omit<Parameters<typeof openAssetAndAccountDialog>[0], "onSuccess">,
  onChoice: (choice: ReceiveChoice) => void,
  dispatch: Dispatch,
) {
  openAssetAndAccountDialog(
    {
      ...options,
      onSuccess: (account, parentAccount) =>
        onChoice(receiveChoiceFromPicker(account, parentAccount)),
    },
    dispatch,
  );
}

export function openReceiveModalForTarget(
  { target, fallbackTarget, currencyIds, ...data }: OpenReceiveFlowData,
  state: State,
  choice?: ReceiveChoice,
  options?: FallbackOptions,
) {
  const params = {
    ...data,
    ...(options?.withReceiveOptions && { currencyIds }),
    ...(options?.fromPicker && { receiveTokenMode: false }),
  };
  if (choice) return choice.openLegacy(params);
  const selected = target ?? fallbackTarget;
  if (!selected) return openModal("MODAL_RECEIVE", params);
  const accountId =
    "accountId" in selected
      ? selected.accountId
      : findReceiveAccountEntry(state.accountEntries, selected.accountUUID)?.legacyId;
  const account = accountId && accountSelector(state, { accountId });
  if (!account) return openModal("MODAL_RECEIVE", params);
  if (selected.assetId === account.currency.id)
    return openModal("MODAL_RECEIVE", { ...params, account });
  const token = account.subAccounts?.find(sub => sub.token.id === selected.assetId);
  return token
    ? openModal("MODAL_RECEIVE", { ...params, account: token, parentAccount: account })
    : openModal("MODAL_RECEIVE", { ...params, account, receiveTokenMode: true });
}
