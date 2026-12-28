import { useCallback, useMemo, useRef, useState } from "react";
import { useAddAccountToolLabels } from "../../copy/useAddAccountToolLabels";
import type { AddAccountToolProps } from "./AddAccountTool.types";
import { ADD_ACCOUNT_TOOL_TEST_IDS } from "./addAccountToolTestIds";
import type { AddAccountToolViewProps } from "./AddAccountToolView.types";

type Run = Readonly<{ id: number; currencyId: string }>;

export function useAddAccountToolViewModel({
  port,
  renderFlow,
  testID = ADD_ACCOUNT_TOOL_TEST_IDS.screen,
}: AddAccountToolProps): AddAccountToolViewProps {
  const labels = useAddAccountToolLabels();
  const [run, setRun] = useState<Run | undefined>();
  const [addedCount, setAddedCount] = useState<number | undefined>();
  const latestRunId = useRef(0);

  const onCurrency = useCallback((currencyId: string) => {
    latestRunId.current += 1;
    setAddedCount(undefined);
    setRun({ id: latestRunId.current, currencyId });
  }, []);
  const onLeave = useCallback(() => {
    latestRunId.current += 1;
    setRun(undefined);
  }, []);

  const currencies = useMemo(
    () => port.currencies.map(({ id, name }) => ({ value: id, label: name })),
    [port.currencies],
  );

  return {
    currencyLabel: labels.currency,
    currencies,
    currencyId: run?.currencyId,
    addedLabel: addedCount === undefined ? undefined : labels.added(addedCount),
    leaveLabel: labels.leave,
    flow: run
      ? {
          key: String(run.id),
          node: renderFlow({
            currencyId: run.currencyId,
            onComplete: count => {
              if (latestRunId.current !== run.id) return;
              setAddedCount(count);
              onLeave();
            },
            onCancel: () => {
              if (latestRunId.current === run.id) onLeave();
            },
          }),
        }
      : undefined,
    onCurrency,
    onLeave,
    testID,
  };
}
