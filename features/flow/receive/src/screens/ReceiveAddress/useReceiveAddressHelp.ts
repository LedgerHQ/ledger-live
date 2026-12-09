import { useCallback, useMemo, useRef, useState } from "react";
import { RECEIVE_HELP_QUESTIONS, type ReceiveAddressCopy } from "../../copy/useReceiveAddressCopy";
import { RECEIVE_URLS } from "../../urls";
import { RECEIVE_PAGES, HELP_QUESTION_NAMES, type ReceiveTracking } from "../../tracking";
import type { ReceiveHelpCardView, ReceiveHelpPanelView } from "./ReceiveAddressView.types";

type Params = Readonly<{
  copy: ReceiveAddressCopy;
  onOpenUrl: (url: string) => void;
  tracking: ReceiveTracking;
}>;

export type ReceiveAddressHelp = Readonly<{
  helpCard: ReceiveHelpCardView;
  helpPanel: ReceiveHelpPanelView | undefined;
}>;

export function useReceiveAddressHelp({ copy, onOpenUrl, tracking }: Params): ReceiveAddressHelp {
  const [isOpen, setIsOpen] = useState(false);

  // The mobile sheet reports its close again once it unmounts: tracked once per opening.
  const isOpenRef = useRef(false);
  const open = useCallback(() => {
    tracking.trackButton("help");
    tracking.trackPage(RECEIVE_PAGES.help);
    isOpenRef.current = true;
    setIsOpen(true);
  }, [tracking]);
  const close = useCallback(() => {
    if (isOpenRef.current) tracking.trackButton("close", RECEIVE_PAGES.help);
    isOpenRef.current = false;
    setIsOpen(false);
  }, [tracking]);

  const questions = useMemo(
    () =>
      RECEIVE_HELP_QUESTIONS.map(id => ({
        id,
        label: copy.helpQuestions[id],
        onPress: () => {
          tracking.trackEvent("faq_clicked", RECEIVE_PAGES.help, { faq: HELP_QUESTION_NAMES[id] });
          onOpenUrl(RECEIVE_URLS[id]);
        },
      })),
    [copy.helpQuestions, onOpenUrl, tracking],
  );

  return useMemo(
    () => ({
      helpCard: { title: copy.helpCardTitle, onPress: open },
      helpPanel: isOpen ? { title: copy.helpTitle, questions, onClose: close } : undefined,
    }),
    [copy.helpCardTitle, copy.helpTitle, open, isOpen, questions, close],
  );
}
