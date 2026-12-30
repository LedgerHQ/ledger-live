import { useDispatch, useSelector } from "LLD/hooks/redux";
import { languageSelector } from "../reducers/settings";
import { useSupportedLanguages } from "./useSupportedLanguages";
import { DEFAULT_LANGUAGE } from "~/config/languages";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { setLanguage } from "../actions/settings";

export const useEnforceSupportedLanguage = () => {
  const language = useSelector(languageSelector);
  const supportedLocales = useSupportedLanguages().locales;
  const dispatch = useDispatch();
  const { i18n } = useTranslation();
  const currentLanguage = supportedLocales.includes(language) ? language : DEFAULT_LANGUAGE.id;

  useEffect(() => {
    if (currentLanguage !== language) {
      dispatch(setLanguage(currentLanguage));
    }
  }, [currentLanguage, dispatch, language]);

  useEffect(() => {
    if (i18n.language !== currentLanguage) {
      i18n.changeLanguage(currentLanguage);
    }
  }, [currentLanguage, i18n]);

  return null;
};
