import { Icons } from "@ledgerhq/react-ui";
import { FormattedAccountItem } from "../../components/FormattedAccountItem";
import { CryptoCurrency } from "@domain/entity-currency-crypto";
import { Account, AnyAccountId } from "@ledgerhq/types-live";
import React, { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { urls } from "~/config/urls";
import { setDrawer } from "~/renderer/drawers/Provider";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";
import { useMaybeAccountName } from "~/renderer/reducers/wallet";
import { useAccountFormatter } from "../AccountsAdded/hooks";
import { getAccountUrl } from "~/renderer/utils";

export const useWarningConfig = (
  currency: CryptoCurrency,
  navigateToEditAccountName: (account: Account) => void,
  navigateToFundAccount: (account: Account) => void,
  isAccountSelectionFlow: boolean,
  emptyAccount?: Account,
  cannotAddMessage?: string,
) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const formatter = useAccountFormatter();
  const emptyAccountName = useMaybeAccountName(emptyAccount);

  const currencyUrl = getUrl(currency);
  const urlFaq = useLocalizedUrl(currencyUrl);

  const formattedAccount = emptyAccount ? formatter(emptyAccount) : null;

  const handleAccountClick = useCallback(
    (accountId: AnyAccountId) => {
      navigate(getAccountUrl(accountId));
      setDrawer();
    },
    [navigate],
  );

  const handleClose = useCallback(() => setDrawer(), []);

  const handleFundAccount = useCallback(
    () => emptyAccount && navigateToFundAccount(emptyAccount),
    [emptyAccount, navigateToFundAccount],
  );

  const emptyAccountWarning = {
    icon: <Icons.WarningFill size="L" color="warning.c70" />,
    title: t("modularAssetDrawer.scanAccounts.warning.title", { currency: currency.name }),
    description: t("modularAssetDrawer.scanAccounts.warning.description", {
      account: emptyAccountName,
    }),
    accountRow:
      formattedAccount && emptyAccount ? (
        <FormattedAccountItem
          account={formattedAccount}
          onClick={() => handleAccountClick(formattedAccount.id)}
          onEdit={() => navigateToEditAccountName(emptyAccount)}
          trailing={isAccountSelectionFlow ? "arrow" : "edit"}
        />
      ) : null,
    primaryAction: {
      text: t("modularAssetDrawer.scanAccounts.warning.cta"),
      onClick: handleFundAccount,
    },
    secondaryAction: {
      text: t("modularAssetDrawer.scanAccounts.warning.close"),
      onClick: handleClose,
    },
  };

  const noAssociatedAccountsWarning = {
    icon: <Icons.InformationFill size="L" color="primary.c80" />,
    title: t("modularAssetDrawer.scanAccounts.warning.title", { currency: currency.name }),
    description: t("modularAssetDrawer.scanAccounts.warning.noAssociatedAccounts.description", {
      currency: currency.name,
    }),
    accountRow: null,
    primaryAction: {
      text: t("modularAssetDrawer.scanAccounts.warning.noAssociatedAccounts.cta", {
        currency: currency.name,
      }),
      onClick: () => openURL(urlFaq),
    },
    secondaryAction: {
      text: t("modularAssetDrawer.scanAccounts.warning.noAssociatedAccounts.close"),
      onClick: handleClose,
    },
  };

  const noAccountsAddedWarning = {
    icon: <Icons.WarningFill size="L" color="warning.c70" />,
    title: t("modularAssetDrawer.scanAccounts.warning.noAccountsAddedWarning.title", {
      currency: currency.name,
    }),
    description: t(getNoAccountsWarningDescriptionKey(currency)),
    accountRow: null,
    primaryAction: {
      text: t("modularAssetDrawer.scanAccounts.warning.noAccountsAddedWarning.close"),
      onClick: handleClose,
    },
    secondaryAction: null,
  };

  const noAccountsToAddWarning = {
    icon: <Icons.WarningFill size="L" color="warning.c70" />,
    title: t("modularAssetDrawer.scanAccounts.warning.title", { currency: currency.name }),
    description: cannotAddMessage,
    accountRow: null,
    primaryAction: {
      text: t("modularAssetDrawer.scanAccounts.warning.close"),
      onClick: handleClose,
    },
    secondaryAction: null,
  };

  return {
    noAccountsAddedWarning,
    emptyAccountWarning,
    noAssociatedAccountsWarning,
    noAccountsToAddWarning,
  };
};

const getUrl = (currency: CryptoCurrency) => {
  const lowerCaseCurrencyId = currency.id.toLowerCase();
  switch (lowerCaseCurrencyId) {
    case "hedera":
      return urls.hedera.supportArticleLink;
    default:
      return "";
  }
};

const getNoAccountsWarningDescriptionKey = (currency: CryptoCurrency): string => {
  const lowerCaseCurrencyId = currency.id.toLowerCase();
  switch (lowerCaseCurrencyId) {
    case "aleo":
      return "aleo.addAccount.warnings.noAccountsAddedWarning.description";
    default:
      return "modularAssetDrawer.scanAccounts.warning.noAccountsAddedWarning.description";
  }
};
