import React from "react";
import { Tag } from "@ledgerhq/lumen-ui-react";

type ChipTagProps = {
  label: string;
  ariaLabel?: string;
  pressed: boolean;
  onPress: () => void;
};

const ChipTag = ({ label, ariaLabel, pressed, onPress }: ChipTagProps) => (
  <Tag
    label={label}
    size="md"
    appearance={pressed ? "accent" : "gray"}
    role="button"
    tabIndex={0}
    aria-label={ariaLabel ?? label}
    aria-pressed={pressed}
    className="cursor-pointer"
    onClick={onPress}
    onKeyDown={event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      onPress();
    }}
  />
);

export default ChipTag;
