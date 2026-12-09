import { useCallback } from "react";
import { Linking } from "react-native";
import { useTranslation } from "~/context/Locale";
import {
  useAcceptGeneralTerms,
  useGeneralTermsAccepted,
  useLocalizedTermsUrl,
} from "~/logic/terms";

export function useTermsOfUseUpdateViewModel() {
  const { t } = useTranslation();
  const accepted = useGeneralTermsAccepted();
  const onAccept = useAcceptGeneralTerms();
  const termsUrl = useLocalizedTermsUrl();

  const onOpenTerms = useCallback(() => {
    Linking.openURL(termsUrl);
  }, [termsUrl]);

  return {
    isOpen: !accepted,
    labels: {
      title: t("updatedTerms.title"),
      intro: t("updatedTerms.body.intro"),
      bulletPoints: [
        t("updatedTerms.body.bulletPoints.0"),
        t("updatedTerms.body.bulletPoints.1"),
        t("updatedTerms.body.bulletPoints.2"),
      ],
      agreement: t("updatedTerms.body.agreement"),
      link: t("updatedTerms.link"),
      cta: t("updatedTerms.cta"),
    },
    onOpenTerms,
    onAccept,
  };
}
