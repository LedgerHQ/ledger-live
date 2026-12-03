import React, { useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { useSelector } from "LLD/hooks/redux";
import { usePerpsHandlers } from "LLD/features/Perps/hooks/usePerpsHandlers";
import { usePredictionsHandlers } from "LLD/features/Predictions/hooks/usePredictionsHandlers";
import { useStakePositionHandlers } from "LLD/features/StakePosition";
import { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import { CurrentAccountHistDB } from "@ledgerhq/live-common/wallet-api/react/types";
import { handlers as loggerHandlers } from "@ledgerhq/live-common/wallet-api/CustomLogger/server";
import { Web3AppWebview } from "../Web3AppWebview";
import { TopBar, TopBarConfig } from "./TopBar";
import Box from "../Box";
import { WebviewAPI, WebviewProps, WebviewState } from "../Web3AppWebview/types";
import { initialWebviewState } from "../Web3AppWebview/helpers";
import { usePTXCustomHandlers } from "../WebPTXPlayer/CustomHandlers";
import { useCurrentAccountHistDB } from "~/renderer/screens/platform/v2/hooks";
import { useMobileView, WebViewWrapperProps } from "~/renderer/hooks/useMobileView";
import { flattenAccountsSelector } from "~/renderer/reducers/accounts";
import { useDeeplinkCustomHandlers, useLiveAppModalCustomHandlers } from "./CustomHandlers";

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1;
  height: 100%;
`;

export const Wrapper = styled(Box).attrs(() => ({
  flex: 1,
}))`
  position: relative;
`;

export type WebPlatformPlayerConfig = {
  topBarConfig?: TopBarConfig;
};

type Props = {
  onClose?: () => void;
  config?: WebPlatformPlayerConfig;
  customHandlers?: WalletAPICustomHandlers;
} & WebviewProps;

export const WebViewWrapper = styled.div<WebViewWrapperProps>`
  flex: 1;
  height: 100%;
  display: flex;
  ${({ mobileView }) =>
    mobileView.display ? `width: ${mobileView.width ?? 355}px;` : "width: 100%;"}
`;

export default function WebPlatformPlayer({
  manifest,
  inputs,
  onClose,
  config,
  Loader,
  ...props
}: Props) {
  const webviewAPIRef = useRef<WebviewAPI>(null);
  const [webviewState, setWebviewState] = useState<WebviewState>(initialWebviewState);

  const accounts = useSelector(flattenAccountsSelector);
  const customPTXHandlers = usePTXCustomHandlers(manifest, accounts);
  const customDeeplinkHandlers = useDeeplinkCustomHandlers();
  const customLiveAppModalHandlers = useLiveAppModalCustomHandlers(manifest);
  const { mobileView, setMobileView } = useMobileView();

  const customPerpsHandlers = usePerpsHandlers(accounts, manifest);
  const customPredictionsHandlers = usePredictionsHandlers(onClose);
  const customStakePositionHandlers = useStakePositionHandlers(accounts);

  const customHandlers = useMemo<WalletAPICustomHandlers>(() => {
    return {
      ...loggerHandlers,
      ...customPTXHandlers,
      ...customDeeplinkHandlers,
      ...customLiveAppModalHandlers,
      ...props.customHandlers,
      ...customPerpsHandlers,
      ...customPredictionsHandlers,
      ...customStakePositionHandlers,
    };
  }, [
    customPTXHandlers,
    props.customHandlers,
    customDeeplinkHandlers,
    customLiveAppModalHandlers,
    customPerpsHandlers,
    customPredictionsHandlers,
    customStakePositionHandlers,
  ]);

  const onStateChange: WebviewProps["onStateChange"] = state => {
    setWebviewState(state);
    props.onStateChange?.(state);
  };

  const [
    currentAccountHistDb,
    setCurrentAccountHistDb,
    currentAccountHistDbLoaded,
  ]: CurrentAccountHistDB = useCurrentAccountHistDB();

  return (
    <Container>
      <Wrapper>
        <TopBar
          manifest={manifest}
          onClose={onClose}
          webviewAPIRef={webviewAPIRef}
          webviewState={webviewState}
          config={config?.topBarConfig}
          setCurrentAccountHistDb={setCurrentAccountHistDb}
          mobileView={mobileView}
          setMobileView={setMobileView}
        />
        <WebViewWrapper mobileView={mobileView}>
          <Web3AppWebview
            manifest={manifest}
            inputs={inputs}
            onStateChange={onStateChange}
            ref={webviewAPIRef}
            customHandlers={customHandlers}
            currentAccountHistDb={currentAccountHistDb}
            setCurrentAccountHistDb={setCurrentAccountHistDb}
            currentAccountHistDbLoaded={currentAccountHistDbLoaded}
            Loader={Loader}
          />
        </WebViewWrapper>
      </Wrapper>
    </Container>
  );
}
