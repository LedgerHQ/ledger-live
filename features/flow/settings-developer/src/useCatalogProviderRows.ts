import { useCallback, useMemo, useRef, useState } from "react";
import type { SettingsDeveloperLabels } from "./copy/useSettingsDeveloperLabels";
import type { SettingsDeveloperPort } from "./ports";
import type { SettingsDeveloperRowViewProps } from "./SettingsDeveloper.types";

const PRODUCTION_PROVIDER = "production";

type UseCatalogProviderRowsParams = Readonly<{
  port: SettingsDeveloperPort;
  labels: SettingsDeveloperLabels;
}>;

export function useCatalogProviderRows({
  port,
  labels,
}: UseCatalogProviderRowsParams): readonly SettingsDeveloperRowViewProps[] {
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

  const onToggleCustomProvider = useCallback(
    (value: boolean) => {
      latestCheck.current++;
      setIsCustomProvider(value);
      setUrl("");
      setIsValid(false);
      setIsChecking(false);
      setValue({ key: "catalogProvider", value: PRODUCTION_PROVIDER });
    },
    [setValue],
  );

  return useMemo(
    () => [
      {
        id: "catalogProviderMode" as const,
        title: labels.catalogProvider.title,
        description: labels.catalogProvider.description,
        trailing: {
          type: "toggle" as const,
          value: isCustomProvider,
          onToggle: onToggleCustomProvider,
        },
        settingId: "myLedgerProvider" as const,
        testID: "settings-developer-catalog-provider",
      },
      ...(isCustomProvider
        ? [
            {
              id: "catalogProviderUrl" as const,
              title: labels.catalogProviderUrl.title,
              trailing: {
                type: "textInput" as const,
                value: url,
                placeholder: labels.catalogProviderUrl.placeholder,
                onValueChange: onChangeUrl,
                submit: {
                  label: labels.catalogProviderUrl.apply,
                  onSelect: onApplyUrl,
                  disabled: url === "" || url === provider || isChecking || !isValid,
                  loading: isChecking,
                },
              },
              settingId: "myLedgerProvider" as const,
              testID: "settings-developer-catalog-provider-url",
            },
          ]
        : []),
    ],
    [
      labels,
      isCustomProvider,
      url,
      provider,
      isChecking,
      isValid,
      onToggleCustomProvider,
      onChangeUrl,
      onApplyUrl,
    ],
  );
}
