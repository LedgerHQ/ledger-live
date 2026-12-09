import React, { useRef } from "react";
import { InfoCard } from "./components/InfoCard";
import { InfoSheet } from "./components/InfoSheet";
import type { SetupInfoViewProps } from "./types";

export function SetupInfoView({ infoCard, infoSheet }: SetupInfoViewProps) {
  const card = useRef<HTMLDivElement>(null);

  return (
    <>
      {infoCard ? <InfoCard ref={card} {...infoCard} /> : null}
      {infoSheet ? (
        <InfoSheet {...infoSheet} onCloseAutoFocus={() => card.current?.focus()} />
      ) : null}
    </>
  );
}
