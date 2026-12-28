import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { urls } from "~/config/urls";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";
import { acceptTerms } from "~/renderer/terms";
import {
  closeTermsOfUseUpdateDialog,
  selectIsTermsOfUseUpdateDialogOpen,
} from "./termsOfUseUpdateDialog";

export type TermsOfUseUpdateLabels = Readonly<{
  title: string;
  intro: string;
  bulletPoints: readonly string[];
  agreement: string;
  link: string;
  cta: string;
}>;

export type TermsOfUseUpdateViewProps = Readonly<{
  isOpen: boolean;
  labels: TermsOfUseUpdateLabels;
  termsUrl: string;
  onOpenTerms: () => void;
  onAccept: () => void;
}>;

export function useTermsOfUseUpdateViewModel(): TermsOfUseUpdateViewProps {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const isOpen = useSelector(selectIsTermsOfUseUpdateDialogOpen);
  const termsUrl = useLocalizedUrl(urls.terms);

  const onOpenTerms = useCallback(() => {
    openURL(termsUrl);
  }, [termsUrl]);

  const onAccept = useCallback(() => {
    acceptTerms();
    dispatch(closeTermsOfUseUpdateDialog());
  }, [dispatch]);

  const labels = useMemo<TermsOfUseUpdateLabels>(
    () => ({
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
    }),
    [t],
  );

  return {
    isOpen,
    labels,
    termsUrl,
    onOpenTerms,
    onAccept,
  };
}
