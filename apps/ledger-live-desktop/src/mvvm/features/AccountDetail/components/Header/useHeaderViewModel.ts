import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  ACCOUNT_DETAIL_BUTTONS,
  ACCOUNT_DETAIL_EVENTS,
  accountButtonClickedProps,
  accountSettingsPageViewProps,
} from "@features/flow-account-detail";
import { track, trackPage } from "@shared/analytics";
import { formatAddress } from "@ledgerhq/live-common/utils/addressUtils";
import { useAccountDisplayName } from "../../hooks/useAccountDisplayName";
import { useAccountReceiveAddress } from "../../hooks/useAccountReads";
import type { AccountDetailTarget } from "../../types";
import { getAccountTrackingFacts } from "../../utils/accountTracking";

export type HeaderViewModel = Readonly<{
  title: string;
  address: string;
  ledgerId: string;
  ticker: string;
  onBack: () => void;
  onOpenSettings: () => void;
  isSettingsOpen: boolean;
  onCloseSettings: () => void;
}>;

export function useHeaderViewModel(target: AccountDetailTarget): HeaderViewModel {
  const { accountUUID, currency } = target;
  const navigate = useNavigate();
  const accountName = useAccountDisplayName(accountUUID);
  const receiveAddress = useAccountReceiveAddress(accountUUID);
  const address = useMemo(
    () =>
      receiveAddress ? formatAddress(receiveAddress, { prefixLength: 4, suffixLength: 4 }) : "",
    [receiveAddress],
  );

  const onBack = useCallback(() => {
    navigate(-1);
  }, [navigate]);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const onOpenSettings = useCallback(() => {
    const facts = getAccountTrackingFacts(target);
    track(
      ACCOUNT_DETAIL_EVENTS.buttonClicked,
      accountButtonClickedProps(facts, ACCOUNT_DETAIL_BUTTONS.accountSettings),
    );
    trackPage({ category: "Account Settings", props: accountSettingsPageViewProps(facts) });
    setIsSettingsOpen(true);
  }, [target]);
  const onCloseSettings = useCallback(() => setIsSettingsOpen(false), []);

  return {
    title: accountName ?? "",
    address,
    ledgerId: currency.id,
    ticker: currency.ticker,
    onBack,
    onOpenSettings,
    isSettingsOpen,
    onCloseSettings,
  };
}
