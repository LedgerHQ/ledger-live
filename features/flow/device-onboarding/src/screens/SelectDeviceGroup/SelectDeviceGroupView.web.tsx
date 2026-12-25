import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { BackCloseBar } from "../../components/BackCloseBar/BackCloseBar";
import { TopGlow } from "../../components/TopGlow/TopGlow";
import { selectDeviceGroupTestIds } from "../../testIds";
import type { SelectDeviceGroupViewProps } from "./types";

export function SelectDeviceGroupView({
  title,
  continueLabel,
  backLabel,
  closeLabel,
  groups,
  selectedGroup,
  onSelectGroup,
  onContinue,
  onBack,
  onClose,
}: SelectDeviceGroupViewProps) {
  return (
    <div
      className="relative isolate flex size-full flex-col overflow-y-auto bg-canvas"
      data-testid={selectDeviceGroupTestIds.screen}
    >
      <TopGlow testID={selectDeviceGroupTestIds.glow} />
      <BackCloseBar
        backLabel={backLabel}
        closeLabel={closeLabel}
        onBack={onBack}
        onClose={onClose}
      />
      <div className="relative mx-auto flex w-full max-w-400 flex-col items-center gap-40 py-48">
        <h1 className="heading-2-semi-bold text-center text-base">{title}</h1>
        <div role="radiogroup" aria-label={title} className="flex w-full flex-col gap-16">
          {groups.map(({ group, label, image }) => (
            <label
              key={group}
              className={`flex w-full cursor-pointer items-center gap-8 overflow-hidden rounded-sm border bg-muted-transparent hover:bg-muted-transparent-hover has-[:focus-visible]:ring-2 ${
                selectedGroup === group ? "border-active" : "border-transparent"
              }`}
            >
              <input
                type="radio"
                name="device-group"
                value={group}
                checked={selectedGroup === group}
                onChange={() => onSelectGroup(group)}
                className="sr-only"
              />
              <img src={image} alt="" className="h-[100px] w-[120px] shrink-0" />
              <span className="body-2 p-8 text-base">{label}</span>
            </label>
          ))}
        </div>
        <Button
          appearance="base"
          size="lg"
          isFull
          disabled={selectedGroup === null}
          onClick={onContinue}
        >
          {continueLabel}
        </Button>
      </div>
    </div>
  );
}
