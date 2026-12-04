import { useCallback, useMemo, useRef, useState } from "react";
import type { SettingsRowField } from "@features/flow-settings";
import type { SettingsDeveloperLabels } from "./copy/useSettingsDeveloperLabels";
import type { SettingsDeveloperPort } from "./ports";
import type { SettingsDeveloperRowViewProps } from "./SettingsDeveloper.types";

const PRODUCTION_PROVIDER = "production";
const PRODUCTION_SEGMENT = "production";
const CUSTOM_SEGMENT = "custom";

type UseCatalogProviderRowParams = Readonly<{
  port: SettingsDeveloperPort;
  labels: SettingsDeveloperLabels;
}>;

export function useCatalogProviderRow({
  port,
  labels,
}: UseCatalogProviderRowParams): SettingsDeveloperRowViewProps {
  const { values, setValue, checkCatalogProvider } = port;
  const provider = values.catalogProvider;
  const [isCustomProvider, setIsCustomProvider] = useState(provider !== PRODUCTION_PROVIDER);
  const [url, setUrl] = useState(provider === PRODUCTION_PROVIDER ? "" : provider);
  const [isValid, setIsValid] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const latestCheck = useRef(0);

  const checkUrl = useCallback(
    async (value: string) => {
      const checkId = ++latestCheck.current;
      setUrl(value);
      setIsValid(false);
      setIsChecking(value !== "");
      if (value === "") return;
      let isCatalog = false;
      try {
        isCatalog = await checkCatalogProvider(value);
      } catch {
        isCatalog = false;
      }
      if (checkId !== latestCheck.current) return;
      setIsValid(isCatalog);
      setIsChecking(false);
    },
    [checkCatalogProvider],
  );

  const onChangeUrl = useCallback(
    (value: string) => {
      void checkUrl(value);
    },
    [checkUrl],
  );

  const onApplyUrl = useCallback(() => {
    setValue({ key: "catalogProvider", value: url });
  }, [setValue, url]);

  const onSelectSegment = useCallback(
    (segment: string) => {
      const isCustom = segment === CUSTOM_SEGMENT;
      if (isCustom === isCustomProvider) return;
      latestCheck.current++;
      setIsCustomProvider(isCustom);
      setUrl("");
      setIsValid(false);
      setIsChecking(false);
      setValue({ key: "catalogProvider", value: PRODUCTION_PROVIDER });
    },
    [isCustomProvider, setValue],
  );

  return useMemo(() => {
    const isUntouched = url === "" || (url === provider && !isValid && !isChecking);
    const helper = (() => {
      if (isUntouched) return undefined;
      if (isChecking) return { text: labels.catalogProvider.checking };
      if (isValid) return { text: labels.catalogProvider.valid, status: "success" as const };
      return { text: labels.catalogProvider.invalid, status: "error" as const };
    })();
    const field: SettingsRowField = {
      value: url,
      placeholder: labels.catalogProvider.placeholder,
      onValueChange: onChangeUrl,
      helper,
      submit: {
        label: labels.catalogProvider.apply,
        onSelect: onApplyUrl,
        disabled: url === "" || url === provider || isChecking || !isValid,
        loading: isChecking,
      },
    };
    return {
      id: "catalogProvider",
      title: labels.catalogProvider.title,
      description: labels.catalogProvider.description,
      trailing: {
        type: "segmented",
        value: isCustomProvider ? CUSTOM_SEGMENT : PRODUCTION_SEGMENT,
        options: [
          { value: PRODUCTION_SEGMENT, label: labels.catalogProvider.production },
          { value: CUSTOM_SEGMENT, label: labels.catalogProvider.custom },
        ],
        onSelectOption: onSelectSegment,
      },
      field: isCustomProvider ? field : undefined,
      settingId: "myLedgerProvider",
      testID: "settings-developer-catalog-provider",
    };
  }, [
    labels,
    isCustomProvider,
    url,
    provider,
    isChecking,
    isValid,
    onSelectSegment,
    onChangeUrl,
    onApplyUrl,
  ]);
}
