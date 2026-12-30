import { useCallback, useState } from "react";
import type { AgentsProps, ConnectLedgerFailure, ExistingAgentsProps } from "./types";

type Step = "intro" | "loading-agents" | ConnectLedgerFailure;

type ExistingAgentsInput = Pick<AgentsProps, "onConnectLedger"> &
  Readonly<{
    canListAgents: boolean;
    hasAgents: boolean;
    hasNoAgents: boolean;
    onCopyPrompt: () => void;
  }>;

type ExistingAgents = ExistingAgentsProps &
  Readonly<{
    failure: ConnectLedgerFailure | undefined;
    onRetry: () => void;
    onCloseFailure: () => void;
  }>;

export function useExistingAgents({
  onConnectLedger,
  canListAgents,
  hasAgents,
  hasNoAgents,
  onCopyPrompt,
}: ExistingAgentsInput): ExistingAgents {
  const [step, setStep] = useState<Step>();
  const leave = useCallback(
    (left: Step) => setStep(current => (current === left ? undefined : current)),
    [],
  );
  const onCloseNoAgentsFound = useCallback(() => leave("loading-agents"), [leave]);

  const failure = step === "failed" || step === "wrong-ledger" ? step : undefined;
  const connect = useCallback(
    (attempt: "new" | "retry") => {
      setStep(undefined);
      void onConnectLedger(attempt).then(outcome => {
        if (outcome === "cancelled") return;
        setStep(outcome === "connected" ? "loading-agents" : outcome);
      });
    },
    [onConnectLedger],
  );

  if (hasAgents && step === "loading-agents") setStep(undefined);

  // The wallet got an identity elsewhere, such as from an enrollment: the failure is over.
  const [couldListAgents, setCouldListAgents] = useState(canListAgents);
  if (couldListAgents !== canListAgents) {
    setCouldListAgents(canListAgents);
    if (canListAgents && failure) setStep(undefined);
  }

  return {
    isIntroOpen: step === "intro",
    isNoAgentsFoundOpen: step === "loading-agents" && hasNoAgents,
    failure,
    onRetry: useCallback(() => connect("retry"), [connect]),
    onCloseFailure: useCallback(() => setStep(undefined), []),
    onOpenIntro: useCallback(() => setStep("intro"), []),
    onCloseIntro: useCallback(() => leave("intro"), [leave]),
    onCloseNoAgentsFound,
    onConnectLedger: useCallback(() => connect("new"), [connect]),
    onCopyPrompt: useCallback(() => {
      onCloseNoAgentsFound();
      onCopyPrompt();
    }, [onCloseNoAgentsFound, onCopyPrompt]),
  };
}
