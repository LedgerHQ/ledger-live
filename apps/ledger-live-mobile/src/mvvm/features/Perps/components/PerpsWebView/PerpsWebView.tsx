import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import React, { forwardRef, useCallback, useMemo } from "react";
import { Platform } from "react-native";
import { Web3AppWebview } from "~/components/Web3AppWebview";
import { WebviewAPI, WebviewState } from "~/components/Web3AppWebview/types";
import SafeAreaView from "~/components/SafeAreaView";
import type { PerpsWebviewInputs } from "LLM/features/Perps/screens/PerpsLiveApp/usePerpsLiveAppViewModel";
import { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import { useDeeplinkCustomHandlers } from "~/components/WebPlatformPlayer/CustomHandlers";
import type { AccountLike } from "@ledgerhq/types-live";
import { usePerpsHandlers } from "LLM/features/Perps/hooks/usePerpsHandlers";
import PerpsSignDrawer from "LLM/features/Perps/components/PerpsSignDrawer";

type Props = {
  manifest: LiveAppManifest;
  setWebviewState: (webviewState: WebviewState) => void;
  inputs: PerpsWebviewInputs;
  accounts: AccountLike[];
};

export const PerpsWebView = forwardRef<WebviewAPI, Props>(
  ({ manifest, setWebviewState, inputs, accounts }, ref) => {
    const customDeeplinkHandlers = useDeeplinkCustomHandlers();
    const {
      handlers: customPerpsHandlers,
      signRequest,
      closeSignRequest,
      clearSignRequest,
    } = usePerpsHandlers(accounts);
    const customHandlers = useMemo<WalletAPICustomHandlers>(() => {
      return {
        ...customDeeplinkHandlers,
        ...customPerpsHandlers,
      };
    }, [customDeeplinkHandlers, customPerpsHandlers]);

    const signRequestId = signRequest?.id;
    const closeSignDrawer = useCallback(() => {
      if (signRequestId !== undefined) closeSignRequest(signRequestId);
    }, [closeSignRequest, signRequestId]);
    const dismissSignDrawer = useCallback(() => {
      if (signRequestId !== undefined) clearSignRequest(signRequestId);
    }, [clearSignRequest, signRequestId]);

    return (
      // Android WebViews before M144 don't pass the nav bar inset to CSS, so the page can't pad it.
      <SafeAreaView
        edges={Platform.OS === "ios" ? [] : ["bottom"]}
        isFlex
        testID="perps-webview-container"
      >
        <Web3AppWebview
          ref={ref}
          manifest={manifest}
          onStateChange={setWebviewState}
          inputs={inputs}
          customHandlers={customHandlers}
        />
        {signRequest && (
          <PerpsSignDrawer
            key={signRequest.id}
            request={signRequest.request}
            manifestId={manifest.id}
            manifestName={manifest.name}
            isOpen={!signRequest.isClosing}
            onClose={closeSignDrawer}
            onDismissed={dismissSignDrawer}
          />
        )}
      </SafeAreaView>
    );
  },
);
