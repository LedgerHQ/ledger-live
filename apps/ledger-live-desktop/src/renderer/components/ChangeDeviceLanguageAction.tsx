import React, { useMemo } from "react";
import installLanguage from "@ledgerhq/live-common/hw/installLanguage";
import { createAction } from "@ledgerhq/live-common/hw/actions/installLanguage";
import { getEnv } from "@shared/env";
import { mockedEventEmitter } from "~/renderer/components/debug/DebugMock";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import DeviceAction, { DeviceActionDefaultRendering } from "./DeviceAction";
import { DeviceBlocker } from "./DeviceAction/DeviceBlocker";
import { useKeepScreenAwake } from "~/renderer/hooks/useKeepScreenAwake";
import { Language } from "@ledgerhq/types-live";
import { useTranslation } from "react-i18next";
import { BoxedIcon, Flex, IconsLegacy, Text } from "@ledgerhq/react-ui";
import { withV3StyleProvider } from "~/renderer/styles/StyleProviderV3";

const installAction = createAction(getEnv("MOCK") ? mockedEventEmitter : installLanguage);
const action = {
  useHook: installAction.useHook,
  mapResult: (status: ReturnType<typeof installAction.useHook>) =>
    installAction.mapResult(status) ? { installed: true } : undefined,
};

const DeviceLanguageInstalled = ({ language }: { language: Language }) => {
  const { t } = useTranslation();

  return (
    <Flex
      flex={1}
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      data-testid="language-installed"
    >
      <BoxedIcon
        Icon={IconsLegacy.CheckAloneMedium}
        iconColor="success.c60"
        size={64}
        iconSize={24}
      />
      <Text variant="large" alignSelf="stretch" mt={9} textAlign="center">
        {t("deviceLocalization.languageInstalled", {
          language: t(`deviceLocalization.languages.${language}`),
        })}
      </Text>
    </Flex>
  );
};

type Props = {
  device?: Device;
  language: Language;
  onResult?: () => void;
  onError?: (error: Error) => void;
  onSuccess: () => void;
};

function ConnectedLanguageAction({
  device,
  ...props
}: Readonly<{
  device: Device;
  request: { language: Language };
  Result: () => React.JSX.Element;
  onResult: () => void;
  onError?: (error: Error) => void;
  inlineRetry: boolean;
}>) {
  const status = action.useHook(device, props.request);
  useKeepScreenAwake(true);
  const isBusy =
    status.device &&
    !status.error &&
    !status.unresponsive &&
    !status.requestQuitApp &&
    !status.languageInstalled;

  return (
    <>
      {isBusy ? <DeviceBlocker /> : null}
      <DeviceActionDefaultRendering status={status} payload={action.mapResult(status)} {...props} />
    </>
  );
}

const ChangeDeviceLanguageAction: React.FC<Props> = ({ device, language, onError, onSuccess }) => {
  const request = useMemo(() => ({ language }), [language]);
  const props = {
    request,
    inlineRetry: false,
    onResult: onSuccess,
    Result: () => <DeviceLanguageInstalled language={language} />,
    onError,
  };

  return device ? (
    <ConnectedLanguageAction device={device} {...props} />
  ) : (
    <DeviceAction action={action} {...props} />
  );
};

export default withV3StyleProvider(React.memo(ChangeDeviceLanguageAction));
