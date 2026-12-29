import { useCallback, useState } from "react";
import type { AgentsProps, ExistingAgentsProps } from "./types";

type Step = "intro" | "loading-agents";

type ExistingAgentsInput = Pick<AgentsProps, "onConnectLedger"> &
  Readonly<{ hasAgents: boolean; hasNoAgents: boolean; onCopyPrompt: () => void }>;

export function useExistingAgents({
  onConnectLedger,
  hasAgents,
  hasNoAgents,
  onCopyPrompt,
}: ExistingAgentsInput): ExistingAgentsProps {
  const [step, setStep] = useState<Step>();
  const leave = useCallback(
    (left: Step) => setStep(current => (current === left ? undefined : current)),
    [],
  );
  const onCloseNoAgentsFound = useCallback(() => leave("loading-agents"), [leave]);

  if (hasAgents && step === "loading-agents") setStep(undefined);

  return {
    isIntroOpen: step === "intro",
    isNoAgentsFoundOpen: step === "loading-agents" && hasNoAgents,
    onOpenIntro: useCallback(() => setStep("intro"), []),
    onCloseIntro: useCallback(() => leave("intro"), [leave]),
    onCloseNoAgentsFound,
    onConnectLedger: useCallback(() => {
      setStep(undefined);
      void onConnectLedger().then(isConnected => {
        if (isConnected) setStep("loading-agents");
      });
    }, [onConnectLedger]),
    onCopyPrompt: useCallback(() => {
      onCloseNoAgentsFound();
      onCopyPrompt();
    }, [onCloseNoAgentsFound, onCopyPrompt]),
  };
}
