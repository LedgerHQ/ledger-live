import { track } from "@shared/analytics";
import { Track } from "@shared/analytics-react";
import React, { useCallback } from "react";
import { useSelector, useDispatch } from "~/context/hooks";
import { useTranslation } from "~/context/Locale";
import { Switch } from "@ledgerhq/native-ui";
import SettingsRow from "~/components/SettingsRow";
import { setPersonalizedRecommendations } from "~/actions/settings";
import { personalizedRecommendationsEnabledSelector } from "~/reducers/settings";
import { updateIdentify } from "~/analytics";

const PersonalizedRecommendationsRow = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const personalizedRecommendationsEnabled = useSelector(
    personalizedRecommendationsEnabledSelector,
  );

  const togglePersonalizedRecommendations = useCallback(
    (value: boolean) => {
      dispatch(setPersonalizedRecommendations(value));
      updateIdentify(undefined, true);
      track(
        "toggle_clicked",
        {
          enabled: value,
          toggle: "Recommendations",
          page: "Page Settings General",
        },
        { mandatory: true },
      );
    },
    [dispatch],
  );

  const title = t("settings.display.personalizedRecommendations");

  return (
    <>
      <Track
        event={
          personalizedRecommendationsEnabled
            ? "EnablePersonalizedRecommendations"
            : "DisablePersonalizedRecommendations"
        }
        onUpdate
      />
      <SettingsRow
        event="PersonalizedRecommendationsRow"
        title={title}
        desc={t("settings.display.personalizedRecommendationsDesc")}
      >
        <Switch
          accessibilityLabel={title}
          checked={personalizedRecommendationsEnabled}
          onChange={togglePersonalizedRecommendations}
        />
      </SettingsRow>
    </>
  );
};

export default PersonalizedRecommendationsRow;
