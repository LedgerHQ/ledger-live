import React from "react";
import CantonDisclaimer from "./CantonDisclaimer";

type CantonAddAccountIntroProps = Readonly<{
  onAllow: () => void;
  onCancel: () => void;
}>;

export default function CantonAddAccountIntro({ onAllow, onCancel }: CantonAddAccountIntroProps) {
  return <CantonDisclaimer onAgree={onAllow} onCancel={onCancel} />;
}
