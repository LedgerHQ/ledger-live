import { useCallback, useState } from "react";
import { useSnackbarsToolLabels } from "../../copy/useSnackbarsToolLabels";
import type { SnackbarsToolProps } from "./SnackbarsTool.types";

const SAME_ID_TOAST = "debug_toast";

export function useSnackbarsToolViewModel({ pushToast }: SnackbarsToolProps) {
  const { defaultText, ...labels } = useSnackbarsToolLabels();
  const [text, setText] = useState(defaultText);
  const [incrementedId, setIncrementedId] = useState(0);

  const onPushIncrementedId = useCallback(() => {
    const id = `toast-${incrementedId}`;
    pushToast({ id, title: `${id}: ${text}` });
    setIncrementedId(previous => previous + 1);
  }, [pushToast, text, incrementedId]);

  const onPushSameId = useCallback(
    () => pushToast({ id: SAME_ID_TOAST, title: text }),
    [pushToast, text],
  );

  return { ...labels, text, onTextChange: setText, onPushIncrementedId, onPushSameId };
}
