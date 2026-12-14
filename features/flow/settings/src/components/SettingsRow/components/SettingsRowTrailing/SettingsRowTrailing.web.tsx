import React from "react";
import {
  Button,
  MediaButton,
  SegmentedControl,
  SegmentedControlButton,
  Switch,
  TextInput,
} from "@ledgerhq/lumen-ui-react";
import { ChevronRight, ExternalLink } from "@ledgerhq/lumen-ui-react/symbols";
import { SettingsRowActions } from "../SettingsRowActions/SettingsRowActions";
import { SettingsRowSelect } from "../SettingsRowSelect/SettingsRowSelect";
import { SettingsRowStepper } from "../SettingsRowStepper/SettingsRowStepper";
import type { SettingsRowTrailingProps } from "./SettingsRowTrailing.types";

export function SettingsRowTrailing({
  trailing,
  rowTitle,
  disabled,
  toggleTestID,
  testID,
}: SettingsRowTrailingProps) {
  switch (trailing.type) {
    case "chevron":
      return <ChevronRight size={20} className="text-muted" />;
    case "externalLink":
      return <ExternalLink size={20} className="text-muted" />;
    case "toggle":
      return (
        <Switch
          selected={trailing.value}
          onChange={trailing.onToggle}
          disabled={disabled}
          aria-label={rowTitle}
          data-testid={toggleTestID}
        />
      );
    case "value":
      return <span className="body-2 text-muted">{trailing.text}</span>;
    case "select":
      return <SettingsRowSelect trailing={trailing} rowTitle={rowTitle} disabled={disabled} />;
    case "stepper":
      return (
        <SettingsRowStepper
          trailing={trailing}
          rowTitle={rowTitle}
          disabled={disabled}
          testID={testID}
        />
      );
    case "button":
      return (
        <Button appearance="gray" size="sm" onClick={trailing.onSelect} disabled={disabled}>
          {trailing.label}
        </Button>
      );
    case "picker":
      return (
        <MediaButton
          appearance="gray"
          size="sm"
          onClick={trailing.onSelect}
          disabled={disabled}
          aria-label={`${rowTitle}, ${trailing.label}`}
        >
          {trailing.label}
        </MediaButton>
      );
    case "textInput":
      return (
        <div className="flex items-center gap-8">
          <TextInput
            className="w-320"
            value={trailing.value}
            placeholder={trailing.placeholder}
            onChange={event => trailing.onValueChange(event.target.value)}
            disabled={disabled}
            aria-label={rowTitle}
            data-testid={testID && `${testID}-input`}
          />
          <Button
            appearance={trailing.submit.appearance ?? "accent"}
            size="sm"
            onClick={trailing.submit.onSelect}
            disabled={disabled || trailing.submit.disabled}
            data-testid={testID && `${testID}-submit`}
          >
            {trailing.submit.label}
          </Button>
        </div>
      );
    case "segmented":
      return (
        <SegmentedControl
          selectedValue={trailing.value}
          onSelectedChange={trailing.onSelectOption}
          disabled={disabled}
          tabLayout="fit"
          aria-label={rowTitle}
        >
          {trailing.options.map(option => (
            <SegmentedControlButton
              key={option.value}
              value={option.value}
              data-testid={testID && `${testID}-segment-${option.value}`}
            >
              {option.label}
            </SegmentedControlButton>
          ))}
        </SegmentedControl>
      );
    case "actions":
      return (
        <SettingsRowActions
          buttons={trailing.buttons}
          menu={trailing.menu}
          rowTitle={rowTitle}
          disabled={disabled}
          testID={testID}
        />
      );
  }
}
