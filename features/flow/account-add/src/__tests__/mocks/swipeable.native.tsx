import React, { type ReactNode } from "react";

type Props = Readonly<{
  children: ReactNode;
  onSwipeableOpenStartDrag?: () => void;
  onSwipeableWillOpen?: () => void;
  renderLeftActions: (
    progress: unknown,
    translation: unknown,
    swipeable: { close: () => void },
  ) => ReactNode;
}>;

/** Renders the row with its left actions already revealed. */
export default function Swipeable({ children, renderLeftActions }: Props) {
  return (
    <>
      {renderLeftActions(undefined, undefined, { close: () => undefined })}
      {children}
    </>
  );
}
