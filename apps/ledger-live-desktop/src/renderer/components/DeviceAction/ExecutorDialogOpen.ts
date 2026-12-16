import { useEffect, useState } from "react";
import { Subject } from "rxjs";

let mounted = 0;
const changes: Subject<boolean> = new Subject();

export const useExecutorDialogOpen = (): boolean => {
  const [open, setOpen] = useState(mounted > 0);
  useEffect(() => {
    const sub = changes.subscribe(setOpen);
    setOpen(mounted > 0);
    return () => sub.unsubscribe();
  }, []);
  return open;
};

export const ExecutorDialogOpenMarker = () => {
  useEffect(() => {
    if (mounted++ === 0) changes.next(true);
    return () => {
      if (--mounted === 0) changes.next(false);
    };
  }, []);
  return null;
};
