import React, { useCallback, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { flattenAccountsSelector } from "~/renderer/reducers/accounts";
import { useNavigate, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { Icon, Text } from "@ledgerhq/react-ui";
import { useRampCatalog } from "@ledgerhq/live-common/platform/providers/RampCatalogProvider/useRampCatalog";

import { Account, AccountLike } from "@ledgerhq/types-live";
import { closeModal } from "~/renderer/actions/modals";
import Modal, { ModalBody } from "~/renderer/components/Modal";
import Box from "~/renderer/components/Box";
import EntryButton from "~/renderer/components/EntryButton/EntryButton";
import CoinsIcon from "./assets/CoinsIcon";
import { track, trackPage } from "@shared/analytics";
import { RECEIVE_SOURCE_PAGE } from "LLD/features/Receive/types";
import { stakeDefaultTrack } from "~/renderer/screens/stake/constants";
import { CryptoCurrency } from "@domain/entity-currency-crypto";
import { TokenCurrency } from "@domain/entity-currency-token";
import { useFetchCurrencyAll } from "@ledgerhq/live-common/exchange/swap/hooks/index";
import { isTokenAccount } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { buildSwapNavigationState } from "LLD/features/Market/utils/swapNavigation";
import { openReceiveFromLegacyModal } from "~/renderer/modals/Receive/openReceiveFromLegacyModal";

const useText = (
  entryPoint: "noFunds" | "getFunds",
  ticker: CryptoCurrency["ticker"] | TokenCurrency["ticker"],
) => {
  const { t } = useTranslation();

  const textMap = {
    noFunds: {
      title: t("stake.noFundsModal.text", { coin: ticker }),
      body: t("stake.noFundsModal.description"),
    },
    getFunds: {
      title: t("stake.getFundsModal.text", { coin: ticker }),
      body: t("stake.getFundsModal.description"),
    },
  };

  return textMap[entryPoint];
};

interface NoFundsStakeModalProps {
  account: AccountLike;
  parentAccount?: Account | undefined | null;
  entryPoint?: "get-funds" | undefined;
}

function pickSwapAccount(
  account: AccountLike,
  parentAccount: Account | null | undefined,
  isAccountInStore: boolean,
  isParentInStore: boolean,
): AccountLike | undefined {
  if (isAccountInStore) return account;
  if (isParentInStore) return parentAccount ?? undefined;
  return undefined;
}

const NoFundsStakeModal = ({ account, parentAccount, entryPoint }: NoFundsStakeModalProps) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: currenciesAll } = useFetchCurrencyAll();

  const currency = isTokenAccount(account) ? account.token : account?.currency;

  const { isCurrencyAvailable } = useRampCatalog();

  const availableOnBuy = !!currency && isCurrencyAvailable(currency.id, "onRamp");

  const availableOnSwap = useMemo(() => {
    return currency && currenciesAll.includes(currency.id);
  }, [currency, currenciesAll]);

  const availableOnReceive = true;
  const accounts = useSelector(flattenAccountsSelector);
  const isAccountInStore = useMemo(
    () => accounts.some(a => a.id === account.id),
    [accounts, account.id],
  );
  const isParentInStore = !!parentAccount && accounts.some(a => a.id === parentAccount.id);

  const modalName = "MODAL_NO_FUNDS_STAKE";

  const onBuy = useCallback(() => {
    track("button_clicked2", {
      button: "buy",
      page: location.pathname,
      ...stakeDefaultTrack,
    });

    dispatch(closeModal(modalName));

    navigate("/exchange", {
      state: {
        account: isTokenAccount(account) ? parentAccount?.id : account.id,
        currency: currency.id,
        mode: "buy",
        returnTo: location.pathname,
      },
    });
  }, [location, dispatch, navigate, account, parentAccount?.id, currency.id]);

  const onSwap = useCallback(() => {
    track("button_clicked2", {
      button: "swap",
      page: location.pathname,
      ...stakeDefaultTrack,
    });

    dispatch(closeModal(modalName));

    navigate("/swap", {
      state: buildSwapNavigationState({
        defaultCurrency: currency,
        fromPath: location.pathname,
        account: pickSwapAccount(account, parentAccount, isAccountInStore, isParentInStore),
        parentAccount: isAccountInStore ? (parentAccount ?? undefined) : undefined,
      }),
    });
  }, [
    currency,
    account,
    isAccountInStore,
    isParentInStore,
    parentAccount,
    location,
    navigate,
    dispatch,
  ]);

  const onReceive = useCallback(() => {
    track("button_clicked2", {
      button: "receive",
      page: location.pathname,
      ...stakeDefaultTrack,
    });

    dispatch(closeModal(modalName));

    dispatch(
      openReceiveFromLegacyModal({
        parentAccount,
        account,
        sourcePage: RECEIVE_SOURCE_PAGE.ACCOUNT_PAGE,
      }),
    );
  }, [parentAccount, account, dispatch, location]);

  const onClose = useCallback(() => {
    dispatch(closeModal(modalName));
  }, [dispatch]);

  useEffect(() => {
    trackPage({
      category: "Stake",
      name: "Service_modal",
      props: {
        source: location.pathname,
      },
    });
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const actionsMap: Record<"buy" | "swap" | "receive", boolean> = {
    buy: availableOnBuy,
    swap: availableOnSwap,
    receive: availableOnReceive,
  };

  /** Capitalise first word for i18n list formatter to produce title e.g. "Buy or swap" */
  const availableActionsFormatted = Object.keys(actionsMap)
    .filter(action => actionsMap[action as keyof typeof actionsMap])
    .map(action => t(`stake.noFundsModal.options.${action}.title`).toLowerCase())
    .map((action, i) =>
      i === 0 ? `${action.substring(0, 1).toUpperCase()}${action.slice(1)}` : action,
    );

  const text = useText(entryPoint === "get-funds" ? "getFunds" : "noFunds", currency.ticker);

  return (
    <Modal name={modalName} centered>
      <ModalBody
        title={t("stake.noFundsModal.title", {
          actions: availableActionsFormatted,
          style: "long",
          type: "disjunction",
        })}
        onClose={onClose}
        render={() => (
          <Box paddingX={20}>
            <Box alignItems="center" mb={24}>
              <CoinsIcon />
            </Box>
            <Box textAlign="center" mb={16}>
              <Text fontWeight="semiBold">{text.title}</Text>
            </Box>
            <Box textAlign="center" mb={24}>
              <Text fontSize={13} fontWeight="regular" color="neutral.c70">
                {text.body}
              </Text>
            </Box>
            {availableOnBuy && (
              <EntryButton
                Icon={() => <Icon name="BuyCryptoAlt" />}
                title={t("stake.noFundsModal.options.buy.title")}
                body={t("stake.noFundsModal.options.buy.body")}
                onClick={onBuy}
                showChevron
              />
            )}
            {availableOnSwap && (
              <EntryButton
                Icon={() => <Icon name="BuyCrypto" />}
                title={t("stake.noFundsModal.options.swap.title")}
                body={t("stake.noFundsModal.options.swap.body")}
                onClick={onSwap}
                showChevron
              />
            )}
            {availableOnReceive && (
              <EntryButton
                Icon={() => <Icon name="ArrowToBottom" />}
                title={t("stake.noFundsModal.options.receive.title")}
                body={t("stake.noFundsModal.options.receive.body")}
                onClick={onReceive}
                showChevron
              />
            )}
          </Box>
        )}
      />
    </Modal>
  );
};

export default NoFundsStakeModal;
