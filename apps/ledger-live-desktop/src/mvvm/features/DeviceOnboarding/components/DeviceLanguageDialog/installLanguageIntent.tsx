import React from "react";
import { Observable } from "rxjs";
import type { IntentPlatformDefinition, Job } from "@features/platform-device-intent";
import { StatusCodes, TransportError } from "@ledgerhq/hw-transport/errors";
import type Transport from "@ledgerhq/hw-transport";
import {
  LanguageInstallRefusedOnDevice,
  LanguageNotFound,
  ManagerNotEnoughSpaceError,
} from "@ledgerhq/live-common/errors";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import ManagerAPI from "@ledgerhq/live-common/manager/api";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import network from "@ledgerhq/live-network/network";
import type { Language, LanguagePackage } from "@ledgerhq/types-live";
import { Button } from "@ledgerhq/lumen-ui-react";
import { Check, InformationFill } from "@ledgerhq/lumen-ui-react/symbols";
import { InfoState } from "@shared/ui-info-state";
import { useTranslation } from "react-i18next";
import { DeviceBlocker } from "~/renderer/components/DeviceAction/DeviceBlocker";
import TranslatedError from "~/renderer/components/TranslatedError";

export type InstallLanguageJobState =
  | { type: "loading" }
  | { type: "unresponsiveDevice" }
  | { type: "device-permission-requested" }
  | { type: "progress"; progress: number }
  | { type: "installed" }
  | { type: "error"; error: Error };

export type InstallLanguageIntentInput = Readonly<{
  language: Language;
}>;

export type InstallLanguageIntentExtraProps = Readonly<{
  language: Language;
  closeLabel: string;
  onRetry: () => void;
}>;

async function uninstallAllLanguages(transport: Transport) {
  await transport.send(0xe0, 0x33, 0xff, 0x00, undefined, [0x9000, 0x5501]);
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

export const installLanguageJob: Job<InstallLanguageJobState, InstallLanguageIntentInput> = ({
  deviceConnectionResult,
  input,
  onResult,
}) =>
  new Observable<InstallLanguageJobState>(subscriber => {
    let cancelled = false;
    const emitError = (error: unknown) => {
      if (cancelled) return;
      subscriber.next({ type: "error", error: toError(error) });
      subscriber.complete();
    };

    subscriber.next({ type: "loading" });

    const run = async () => {
      const transport = new DmkCompatTransport(
        deviceConnectionResult.dmk,
        deviceConnectionResult.sessionId,
      );
      let unresponsive = false;
      const timer = setTimeout(() => {
        unresponsive = true;
        subscriber.next({ type: "unresponsiveDevice" });
      }, 1000);
      subscriber.add(() => clearTimeout(timer));
      const deviceInfo = await getDeviceInfo(transport);
      clearTimeout(timer);
      if (cancelled) return;
      if (unresponsive) subscriber.next({ type: "loading" });

      if (input.language === "english") {
        await uninstallAllLanguages(transport);
        if (cancelled) return;
        subscriber.next({ type: "installed" });
        onResult(undefined);
        subscriber.complete();
        return;
      }

      const languages = await ManagerAPI.getLanguagePackagesForDevice(deviceInfo);
      if (cancelled) return;

      const packs: LanguagePackage[] = languages.filter(
        (pack: LanguagePackage) => pack.language === input.language,
      );
      if (!packs.length) {
        emitError(new LanguageNotFound(input.language));
        return;
      }

      const { data: rawApdus } = await network({
        method: "GET",
        url: packs[0].apdu_install_url,
      });
      if (cancelled) return;

      const apdus = String(rawApdus).split(/\r?\n/).filter(Boolean);
      await uninstallAllLanguages(transport);
      if (cancelled) return;

      for (let i = 0; i < apdus.length; i++) {
        if (cancelled) return;
        if (apdus[i].startsWith("e030")) {
          subscriber.next({ type: "device-permission-requested" });
        }

        const response = await transport.exchange(Buffer.from(apdus[i], "hex"));
        if (cancelled) return;

        const status = response.readUInt16BE(response.length - 2);
        const statusStr = status.toString(16);

        if (status === StatusCodes.USER_REFUSED_ON_DEVICE) {
          emitError(new LanguageInstallRefusedOnDevice(statusStr));
          return;
        }
        if (status === StatusCodes.NOT_ENOUGH_SPACE) {
          emitError(new ManagerNotEnoughSpaceError());
          return;
        }
        if (status !== StatusCodes.OK) {
          emitError(new TransportError("Unexpected device response", statusStr));
          return;
        }

        subscriber.next({ type: "progress", progress: (i + 1) / apdus.length });
      }

      subscriber.next({ type: "installed" });
      onResult(undefined);
      subscriber.complete();
    };

    run().catch(emitError);

    return () => {
      cancelled = true;
    };
  });

export function InstallLanguageIntentComponent({
  jobState,
  extraProps,
  onClose,
}: Readonly<{
  jobState: InstallLanguageJobState | undefined;
  extraProps: InstallLanguageIntentExtraProps;
  onClose: () => void;
}>) {
  const { t } = useTranslation();

  if (!jobState || jobState.type === "loading" || jobState.type === "unresponsiveDevice") {
    return (
      <>
        {jobState?.type !== "unresponsiveDevice" && <DeviceBlocker />}
        <InfoState preset="info" size="hug" title={t("deviceLocalization.installingLanguage")} />
      </>
    );
  }

  if (jobState.type === "device-permission-requested") {
    return (
      <div data-testid="allow-language-installation">
        <DeviceBlocker />
        <InfoState
          preset="spot"
          spotProps={{ icon: InformationFill }}
          backgroundTone="info"
          size="hug"
          title={t("deviceLocalization.allowLanguageInstallation")}
        />
      </div>
    );
  }

  if (jobState.type === "progress") {
    const percent = Math.round(jobState.progress * 100);
    return (
      <>
        <DeviceBlocker />
        <InfoState
          preset="info"
          size="hug"
          title={t("deviceLocalization.installingLanguage")}
          description={`${percent}%`}
        />
      </>
    );
  }

  if (jobState.type === "error") {
    return (
      <InfoState
        preset="error"
        size="hug"
        title={<TranslatedError error={jobState.error} field="title" />}
        description={<TranslatedError error={jobState.error} field="description" />}
        primaryCta={{
          label: t("common.retry"),
          onPress: extraProps.onRetry,
        }}
        secondaryCta={{
          label: extraProps.closeLabel,
          onPress: onClose,
        }}
        testID="device-onboarding-language-error"
      />
    );
  }

  return (
    <div data-testid="language-installed">
      <InfoState
        preset="spot"
        spotProps={{ appearance: "success", icon: Check }}
        backgroundTone="success"
        size="hug"
        title={t("deviceLocalization.languageInstalled", {
          language: t(`deviceLocalization.languages.${extraProps.language}`),
        })}
        content={
          <Button
            appearance="base"
            size="lg"
            isFull
            onClick={onClose}
            data-testid="device-onboarding-language-close"
          >
            {extraProps.closeLabel}
          </Button>
        }
      />
    </div>
  );
}

export const installLanguageIntentPlatformDefinition: IntentPlatformDefinition<
  InstallLanguageJobState,
  InstallLanguageIntentInput,
  InstallLanguageIntentExtraProps
> = {
  label: "Install language",
  requiresConnectedDevice: true,
  delegateDeviceLockStateHandlingToExecutor: true,
  job: installLanguageJob,
  component: InstallLanguageIntentComponent,
};
