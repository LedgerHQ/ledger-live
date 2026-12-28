import React, { useMemo, memo, useCallback } from "react";
import { useNotEnoughMemoryToInstall } from "@ledgerhq/live-common/apps/react";
import { getCryptoCurrencyById, CryptoCurrency } from "@domain/entity-currency-crypto";
import { App } from "@ledgerhq/types-live";
import { State, Action, InstalledItem } from "@ledgerhq/live-common/apps/types";
import { isAppAssociatedCurrencySupported } from "./isAppAssociatedCurrencySupported";
import styled from "styled-components";
import { Trans } from "react-i18next";
import { CheckmarkCircleFill } from "@ledgerhq/lumen-ui-react/symbols";

import ByteSize from "~/renderer/components/ByteSize";
import Text from "~/renderer/components/Text";
import Ellipsis from "~/renderer/components/Ellipsis";
import Box from "~/renderer/components/Box";
import IconCheckFull from "~/renderer/icons/CheckFull";
import IconInfoCircleFull from "~/renderer/icons/InfoCircleFull";
import AppActions from "./AppActions";
import AppIcon from "./AppIcon";
import AppDeveloper from "./AppDeveloper";
import { useFeature, useFeatureFlags } from "@features/platform-feature-flags";
import ToolTip from "~/renderer/components/Tooltip";

const AppRowContainer = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  border-top: 1px solid ${p => p.theme.colors.neutral.c30};
  padding: 20px;
  font-size: 12px;
`;

const AppTitleAndSubtitleContainer = styled.div`
  flex: 1;
  flex-direction: column;
  padding: 0px 15px;
  max-height: 40px;
  min-width: 160px;
  & > * {
    display: block;
  }
`;

const AppTitleText = styled(Text).attrs({
  ff: "Inter|Bold",
  fontSize: 3,
  color: "neutral.c100",
})`
  flex-shrink: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const AppSubtitleText = styled(Text).attrs({
  ff: "Inter|Regular",
  fontSize: 3,
  color: "neutral.c70",
})`
  flex-shrink: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const appInfoSeparatorString = " • ";

type Props = {
  optimisticState: State;
  state: State;
  app: App;
  installed: InstalledItem | undefined | null;
  appStoreView: boolean;
  onlyUpdate?: boolean;
  forceUninstall?: boolean;
  showActions?: boolean;
  dispatch: (a: Action) => void;
  setAppInstallDep?: (a: { app: App; dependencies: App[] }) => void;
  /** Installs the app, through the community app disclaimer when needed. */
  installApp?: (app: App) => void;
  setAppUninstallDep?: (a: { dependents: App[]; app: App }) => void;
  addAccount?: (a: CryptoCurrency) => void;
};

const Item = ({
  optimisticState,
  state,
  app,
  installed,
  appStoreView,
  onlyUpdate,
  forceUninstall,
  showActions = true,
  dispatch,
  setAppInstallDep,
  installApp,
  setAppUninstallDep,
  addAccount,
}: Props) => {
  const { name } = app;
  const { deviceModel, deviceInfo } = state;
  const notEnoughMemoryToInstall = useNotEnoughMemoryToInstall(optimisticState, name);
  const currency = useMemo(
    () => (app.currencyId && getCryptoCurrencyById(app.currencyId)) || undefined,
    [app.currencyId],
  );
  const onAddAccount = useCallback(() => {
    if (addAccount && currency) addAccount(currency);
  }, [addAccount, currency]);
  const version = (installed && installed.version) || app.version;
  const newVersion = installed && installed.availableVersion;
  const availableApp = useMemo(
    () => state.apps.find(({ name }) => name === app.name),
    [app.name, state.apps],
  );

  const features = useFeatureFlags();
  const isLiveSupported = isAppAssociatedCurrencySupported({ app, features });

  const bytes = useMemo(
    () =>
      (onlyUpdate && availableApp?.bytes) ||
      ((installed && installed.blocks) || 0) * deviceModel.getBlockSize(deviceInfo.version) ||
      app.bytes ||
      0,
    [app.bytes, availableApp?.bytes, deviceInfo.version, deviceModel, installed, onlyUpdate],
  );

  const { enabled: displayAppDeveloperName } = useFeature("myLedgerDisplayAppDeveloperName") || {};

  const appTitle = `${app.displayName}${currency ? ` (${currency.ticker})` : ""}`;

  const appSubtitle = (
    <>
      <Trans
        i18nKey="manager.applist.item.version"
        values={{
          version: onlyUpdate && newVersion && newVersion !== version ? newVersion : version,
        }}
      />
      {appInfoSeparatorString}
      <ByteSize value={bytes} deviceModel={deviceModel} firmwareVersion={deviceInfo.version} />
    </>
  );

  return (
    <AppRowContainer id={`managerAppsList-${name}`}>
      <Box flex="0.7" horizontal>
        <AppIcon app={app} />
        <ToolTip
          content={
            <>
              {appTitle}
              {appInfoSeparatorString}
              {appSubtitle}
            </>
          }
        >
          <AppTitleAndSubtitleContainer>
            <AppTitleText>{appTitle}</AppTitleText>
            <AppSubtitleText>{appSubtitle}</AppSubtitleText>
          </AppTitleAndSubtitleContainer>
        </ToolTip>
      </Box>
      {displayAppDeveloperName ? (
        <Box flex="0.5" horizontal alignItems="center" ml={5} overflow="hidden">
          <AppDeveloper app={app} />
        </Box>
      ) : null}
      <Box flex="0.7" noShrink horizontal alignContent="center" justifyContent="flex-start" ml={5}>
        {isLiveSupported ? (
          <>
            {displayAppDeveloperName ? (
              <CheckmarkCircleFill size={16} className="shrink-0 text-interactive" />
            ) : (
              <Box>
                <IconCheckFull size={16} />
              </Box>
            )}
            <Ellipsis ml={2} ff="Inter|Regular" color="neutral.c70" fontSize={3}>
              <Trans i18nKey="manager.applist.item.supported" />
            </Ellipsis>
          </>
        ) : currency ? (
          <>
            <Box>
              <IconInfoCircleFull size={16} />
            </Box>
            <Ellipsis ml={2} ff="Inter|Regular" color="neutral.c70" fontSize={3}>
              <Trans i18nKey="manager.applist.item.not_supported" />
            </Ellipsis>
          </>
        ) : null}
      </Box>

      <AppActions
        state={state}
        app={app}
        installed={installed}
        dispatch={dispatch}
        forceUninstall={forceUninstall}
        appStoreView={appStoreView}
        onlyUpdate={onlyUpdate}
        showActions={showActions}
        notEnoughMemoryToInstall={notEnoughMemoryToInstall}
        setAppInstallDep={setAppInstallDep}
        installApp={installApp}
        setAppUninstallDep={setAppUninstallDep}
        isLiveSupported={isLiveSupported}
        addAccount={onAddAccount}
      />
    </AppRowContainer>
  );
};

export default memo<Props>(Item);
