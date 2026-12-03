import { useCallback } from "react";
import type { Account } from "@ledgerhq/types-live";
import { useDispatch } from "LLD/hooks/redux";
import { useLLDCoinFamily } from "~/renderer/families";
import { useTokenTypes } from "~/renderer/families/useTokenTypes";
import { useLegacyAccount } from "../../../hooks/legacy/useLegacyAccount";
import type { AccountDetailTarget } from "../../../types";

export type AddAssetViewModel = Readonly<{
  isVisible: boolean;
  onAddAsset: () => void;
}>;

export const useAddAssetViewModel = ({
  accountUUID,
  currency,
}: AccountDetailTarget): AddAssetViewModel => {
  const dispatch = useDispatch();
  const legacyAccount = useLegacyAccount(accountUUID);
  const { addAssetAction } = useLLDCoinFamily<Account, never, never, never>(currency.family);
  const tokenTypes = useTokenTypes(currency);

  const onAddAsset = useCallback(() => {
    if (legacyAccount) addAssetAction?.({ account: legacyAccount, dispatch });
  }, [legacyAccount, addAssetAction, dispatch]);

  const isVisible = addAssetAction !== undefined && tokenTypes.length > 0;

  return { isVisible, onAddAsset };
};
