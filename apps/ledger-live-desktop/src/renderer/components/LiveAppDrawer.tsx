import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useTranslation } from "react-i18next";
import { SideDrawer } from "~/renderer/components/SideDrawer";
import CheckBox from "~/renderer/components/CheckBox";
import Button from "~/renderer/components/Button";
import { openURL } from "~/renderer/linking";
import Box from "~/renderer/components/Box";
import { dismissBanner } from "~/renderer/actions/settings";
import { closePlatformAppDrawer } from "~/renderer/actions/UI";
import { platformAppDrawerStateSelector } from "~/renderer/reducers/UI";
import Text from "./Text";
import { AppDetails } from "./Platform/AppDetails";
import ExternalLink from "./ExternalLink/index";
import LiveAppDisclaimer from "./WebPlatformPlayer/LiveAppDisclaimer";
import { AppManifest } from "@ledgerhq/live-common/wallet-api/types";
import DeviceAction from "~/renderer/components/DeviceAction";
import {
  StartExchangeErrorResult,
  StartExchangeSuccessResult,
} from "@ledgerhq/live-common/hw/actions/startExchange";
import { Operation } from "@ledgerhq/types-live";

import CompleteExchange, {
  type CloseExchangeCompleteOptions,
  type Data as CompleteExchangeData,
  isCompleteExchangeData,
} from "~/renderer/modals/Platform/Exchange/CompleteExchange/Body";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/Exchange/server";
import { getIncompatibleCurrencyKeys } from "@ledgerhq/live-common/exchange/swap/index";
import { Exchange, isExchangeSwap } from "@ledgerhq/live-common/exchange/types";
import { HardwareUpdate, renderLoading } from "./DeviceAction/rendering";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import { HOOKS_TRACKING_LOCATIONS } from "../analytics/hooks/variables";
import { getProviderName } from "@ledgerhq/live-common/exchange/swap/utils/index";
import { useStartExchangeAction } from "../hooks/useConnectAppAction";
import { useSyncAccountsById } from "~/renderer/hooks/useSyncAccountsById";

const Divider = styled(Box)`
  border: 1px solid ${p => p.theme.colors.neutral.c40};
`;

const ContentWrapper = styled.main`
  display: flex;
  flex-direction: column;
  max-height: calc(100% - 62px);
  overflow: auto;
  flex: 1;
  justify-content: space-between;
`;

export type StartExchangeData = {
  onCancel?: (startExchangeError: StartExchangeErrorResult) => void;
  exchangeType: ExchangeType;
  provider?: string;
  exchange?: Exchange;
  onResult: (startExchangeResult: StartExchangeSuccessResult) => void;
};

export function isStartExchangeData(data: unknown): data is StartExchangeData {
  if (data === null || typeof data !== "object") {
    return false;
  }
  return "exchangeType" in data;
}

type ExchangeStatus = "broadcasting" | "completed" | "cancelled";

class DrawerClosedError extends Error {
  override name = "DrawerClosedError";
}

export const LiveAppDrawer = () => {
  const [dismissDisclaimerChecked, setDismissDisclaimerChecked] = useState<boolean>(false);
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const device = useSelector(getCurrentDevice);
  const syncAccountsById = useSyncAccountsById();

  // @ts-expect-error how to type payload?
  const {
    isOpen,
    payload,
  }: {
    isOpen: boolean;
    payload: {
      title: string;
      type: string;
      manifest: AppManifest;
      disclaimerId: string;
      data?: StartExchangeData | CompleteExchangeData;
      next: (manifest: AppManifest, isChecked: boolean) => void;
    };
  } = useSelector(platformAppDrawerStateSelector);

  const onContinue = useCallback(() => {
    if (payload && payload.type === "DAPP_DISCLAIMER") {
      const { manifest, disclaimerId, next } = payload;
      if (dismissDisclaimerChecked && disclaimerId) {
        dispatch(dismissBanner(disclaimerId));
      }
      dispatch(closePlatformAppDrawer());
      next(manifest, dismissDisclaimerChecked);
    }
  }, [dismissDisclaimerChecked, dispatch, payload]);

  const exchangeStatusRef = useRef(new WeakMap<CompleteExchangeData, ExchangeStatus>());
  const [shouldRestoreDrawerFocusOnClose, setShouldRestoreDrawerFocusOnClose] = useState(true);

  useEffect(() => {
    if (!isOpen && !shouldRestoreDrawerFocusOnClose) {
      setShouldRestoreDrawerFocusOnClose(true);
    }
  }, [isOpen, shouldRestoreDrawerFocusOnClose]);

  const onCloseExchangeComplete = useCallback(
    ({ shouldRestoreFocusOnClose = true }: CloseExchangeCompleteOptions = {}) => {
      setShouldRestoreDrawerFocusOnClose(shouldRestoreFocusOnClose);
      dispatch(closePlatformAppDrawer());
    },
    [dispatch],
  );

  const action = useStartExchangeAction();

  const drawerContent = useMemo(() => {
    if (!payload) {
      return null;
    }

    const { type, manifest, data } = payload;

    switch (type) {
      case "DAPP_INFO":
        return manifest ? (
          <Box pt={7} px={6}>
            <AppDetails manifest={manifest} />
            <Divider my={6} />
            <Text ff="Inter|SemiBold">{t(`platform.app.informations.website`)}</Text>
            <Text ff="Inter" color="#8a80db">
              <ExternalLink
                label={manifest?.homepageUrl}
                isInternal={false}
                onClick={() => openURL(manifest?.homepageUrl)}
              />
            </Text>
          </Box>
        ) : null;
      case "DAPP_DISCLAIMER":
        return (
          <>
            <Box px={6} flex={1} justifyContent="center">
              <Box>{manifest ? <LiveAppDisclaimer manifest={manifest} /> : null}</Box>
            </Box>

            <Box pb={24}>
              <Divider my={24} />
              <Box px={6} horizontal alignItems="center" justifyContent="space-between">
                <Box
                  horizontal
                  alignItems="flex-start"
                  onClick={() => setDismissDisclaimerChecked(!dismissDisclaimerChecked)}
                  style={{
                    flex: 1,
                    cursor: "pointer",
                  }}
                >
                  <CheckBox isChecked={dismissDisclaimerChecked} data-testid="dismiss-disclaimer" />
                  <Text
                    ff="Inter|SemiBold"
                    fontSize={4}
                    style={{
                      marginLeft: 8,
                      overflowWrap: "break-word",
                      flex: 1,
                    }}
                  >
                    {t("platform.disclaimer.checkbox")}
                  </Text>
                </Box>

                <Button primary onClick={onContinue} data-testid="drawer-continue-button">
                  {t("platform.disclaimer.CTA")}
                </Button>
              </Box>
            </Box>
          </>
        );
      case "EXCHANGE_START": {
        if (data && isStartExchangeData(data)) {
          if (device?.modelId === "nanoS" && data.exchange && isExchangeSwap(data.exchange)) {
            if (data.provider && ["thorswap", "lifi"].includes(data.provider)) {
              return (
                <HardwareUpdate
                  i18nKeyTitle="swap.wrongDevice.title"
                  i18nKeyDescription="swap.wrongDevice.description"
                  i18nKeyValues={{ provider: getProviderName(data.provider) }}
                  variant="provider"
                  provider={data.provider}
                  sourceCurrency={data.exchange.fromCurrency.id}
                  targetCurrency={data.exchange.toCurrency.id}
                />
              );
            }
            const keys = getIncompatibleCurrencyKeys(data.exchange);
            if (keys) {
              return (
                <HardwareUpdate
                  i18nKeyTitle={keys.title}
                  i18nKeyDescription={keys.description}
                  variant="currency"
                  sourceCurrency={data.exchange.fromCurrency.id}
                  targetCurrency={data.exchange.toCurrency.id}
                />
              );
            }
          }
          return (
            <DeviceAction
              action={action}
              request={data}
              Result={() => renderLoading()}
              location={HOOKS_TRACKING_LOCATIONS.exchange}
              onResult={result => {
                if ("startExchangeResult" in result) {
                  data.onResult(result.startExchangeResult);
                }
                if ("startExchangeError" in result) {
                  data.onCancel?.(result.startExchangeError);
                  dispatch(closePlatformAppDrawer());
                }
              }}
            />
          );
        }
        return null;
      }
      case "EXCHANGE_COMPLETE": {
        if (data && isCompleteExchangeData(data)) {
          const wrappedData = {
            ...data,
            onResult: (operation: Operation) => {
              const fromId =
                data.exchange.fromAccount.type === "TokenAccount"
                  ? data.exchange.fromParentAccount?.id
                  : data.exchange.fromAccount.id;
              const ids = fromId ? [fromId] : [];
              if ("toAccount" in data.exchange && data.exchange.toAccount) {
                const toId =
                  data.exchange.toAccount.type === "TokenAccount"
                    ? data.exchange.toParentAccount?.id
                    : data.exchange.toAccount.id;
                if (toId) ids.push(toId);
              }
              syncAccountsById(ids);
              exchangeStatusRef.current.set(data, "completed");
              data.onResult(operation);
            },
          };
          return (
            <CompleteExchange
              data={wrappedData}
              onClose={onCloseExchangeComplete}
              tryStartBroadcast={() => {
                if (exchangeStatusRef.current.get(data) === "cancelled") return false;
                exchangeStatusRef.current.set(data, "broadcasting");
                return true;
              }}
            />
          );
        }
        return null;
      }
      default:
        return null;
    }
  }, [
    payload,
    t,
    dismissDisclaimerChecked,
    onContinue,
    onCloseExchangeComplete,
    device?.modelId,
    action,
    dispatch,
    syncAccountsById,
  ]);

  return (
    <SideDrawer
      title={payload ? t(payload.title) : ""}
      isOpen={isOpen}
      onRequestClose={() => {
        const data = payload?.data;
        const completeExchangeData = isCompleteExchangeData(data) ? data : undefined;
        const exchangeStatus =
          completeExchangeData && exchangeStatusRef.current.get(completeExchangeData);
        const exchangeCompleted = exchangeStatus === "completed";
        if (!exchangeStatus) {
          if (completeExchangeData) {
            exchangeStatusRef.current.set(completeExchangeData, "cancelled");
          }
          data?.onCancel?.({
            error: new DrawerClosedError("User closed the drawer"),
            name: "DrawerClosedError",
            message: "User closed the drawer",
          });
        }
        // A completed exchange tears down the swap <webview> that had focus before the
        // drawer opened, so restoring focus to it on close crashes (focus-trap calls
        // WebViewElement.focus() on a detached guest). Only restore focus when the drawer
        // is dismissed before completing, where the webview is still alive. Set the flag
        // before dispatching the close so SideDrawer never reads a stale value on the close
        // render (mirrors onCloseExchangeComplete's ordering).
        setShouldRestoreDrawerFocusOnClose(!exchangeCompleted);
        dispatch(closePlatformAppDrawer());
      }}
      direction="left"
      shouldRestoreFocusOnClose={shouldRestoreDrawerFocusOnClose}
    >
      <ContentWrapper>{drawerContent}</ContentWrapper>
    </SideDrawer>
  );
};
