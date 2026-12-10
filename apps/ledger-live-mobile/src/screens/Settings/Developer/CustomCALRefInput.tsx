import React, { useCallback, useEffect, useState } from "react";
import useEnv from "@features/platform-env";
import { setEnv } from "@shared/env";
import { Box, Button, Switch, Text, TextInput } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "~/context/Locale";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { prepareCurrency } from "~/bridge/cache";

const CustomCALRefInput = () => {
  const { t } = useTranslation();
  const ref = useEnv("CAL_REF");
  const [inputValue, setInputValue] = useState(ref || "branch:next");
  const [buttonIsDisabled, setButtonIsDisabled] = useState(ref === inputValue || inputValue === "");
  const [enableCustomRef, setEnableCustomRef] = useState(!!ref);

  useEffect(() => {
    setButtonIsDisabled(ref === inputValue || inputValue === "");
  }, [ref, inputValue]);

  const updateRef = useCallback((ref: string) => {
    setEnv("CAL_REF", ref);
    const currenciesToUpdate = ["solana"];
    for (const currency of currenciesToUpdate) {
      prepareCurrency(getCryptoCurrencyById(currency), { forceUpdate: true });
    }
  }, []);

  const handleOnClick = useCallback(() => {
    updateRef(inputValue);
  }, [inputValue, updateRef]);

  const handleOnChange = useCallback((value: string) => {
    setInputValue(value);
  }, []);

  const handleOnChangeSwitch = useCallback(() => {
    if (enableCustomRef) {
      setEnableCustomRef(false);
      updateRef("");
    } else {
      setEnableCustomRef(true);
      updateRef(inputValue);
    }
  }, [enableCustomRef, inputValue, updateRef]);

  return (
    <Box lx={{ flex: 1, padding: "s16", gap: "s16" }}>
      <Box lx={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text typography="body2" lx={{ color: "base", flex: 1 }}>
          {t(`settings.developer.customCALRef.${enableCustomRef ? "disable" : "enable"}`)}
        </Text>
        <Switch
          testID="custom-cal-ref-switch"
          checked={enableCustomRef}
          onCheckedChange={handleOnChangeSwitch}
        />
      </Box>

      {enableCustomRef ? (
        <>
          <TextInput
            label={t("settings.developer.customCALRef.title")}
            value={inputValue}
            onChangeText={handleOnChange}
            testID="custom-cal-ref-input"
          />
          <Button
            appearance="base"
            size="lg"
            isFull
            disabled={buttonIsDisabled}
            onPress={handleOnClick}
          >
            {t("common.apply")}
          </Button>
        </>
      ) : null}
    </Box>
  );
};

export default CustomCALRefInput;
