import React from "react";
import {
  Box,
  Button,
  Pressable,
  SegmentedControl,
  SegmentedControlButton,
  Switch,
  Text,
  TextInput,
} from "@ledgerhq/lumen-ui-rnative";
import { ChevronRight, ExternalLink } from "@ledgerhq/lumen-ui-rnative/symbols";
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
      return <ChevronRight size={24} color="muted" />;
    case "externalLink":
      return <ExternalLink size={24} color="muted" />;
    case "toggle":
      return (
        <Switch
          checked={trailing.value}
          onCheckedChange={trailing.onToggle}
          disabled={disabled}
          accessibilityLabel={rowTitle}
          testID={toggleTestID}
        />
      );
    case "value":
      return (
        <Text typography="body2" lx={{ color: "muted" }}>
          {trailing.text}
        </Text>
      );
    case "select":
      return (
        <SettingsRowSelect
          trailing={trailing}
          rowTitle={rowTitle}
          disabled={disabled}
          testID={testID}
        />
      );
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
        <Button
          appearance="gray"
          size="sm"
          onPress={trailing.onSelect}
          disabled={disabled}
          testID={testID && `${testID}-button`}
        >
          {trailing.label}
        </Button>
      );
    case "picker":
      return (
        <Pressable
          onPress={trailing.onSelect}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={rowTitle}
          accessibilityValue={{ text: trailing.label }}
        >
          <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
            <Text typography="body2" lx={{ color: "muted" }}>
              {trailing.label}
            </Text>
            <ChevronRight size={24} color="muted" />
          </Box>
        </Pressable>
      );
    case "textInput":
      return (
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
          <TextInput
            value={trailing.value}
            placeholder={trailing.placeholder}
            onChangeText={trailing.onValueChange}
            editable={!disabled}
            accessibilityLabel={rowTitle}
            testID={testID && `${testID}-input`}
          />
          <Button
            appearance={trailing.submit.appearance ?? "accent"}
            size="sm"
            onPress={trailing.submit.onSelect}
            disabled={disabled || trailing.submit.disabled}
            testID={testID && `${testID}-submit`}
          >
            {trailing.submit.label}
          </Button>
        </Box>
      );
    case "segmented":
      return (
        <SegmentedControl
          selectedValue={trailing.value}
          onSelectedChange={trailing.onSelectOption}
          disabled={disabled}
          tabLayout="fit"
          accessibilityLabel={rowTitle}
        >
          {trailing.options.map(option => (
            <SegmentedControlButton
              key={option.value}
              value={option.value}
              testID={testID && `${testID}-segment-${option.value}`}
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
