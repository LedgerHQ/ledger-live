import React, { useCallback, useId, type ChangeEvent, type Ref } from "react";
import { Banner, Button, Checkbox, TextInput } from "@ledgerhq/lumen-ui-react";
import {
  API_KEY_LABEL,
  KEY_WARNING_TEXT,
  KEY_WARNING_TITLE,
  REMEMBER_KEY_LABEL,
} from "./explainMessages";
import type { ApiKeyModel } from "./useExplainViewModel";

export type ApiKeyFieldProps = Omit<ApiKeyModel, "fieldGeneration"> & {
  inputRef: Ref<HTMLInputElement | HTMLTextAreaElement>;
};

function KeyInput({
  remember,
  onRememberChange,
  error,
  onTypedChange,
  inputRef,
}: Pick<
  ApiKeyFieldProps,
  "remember" | "onRememberChange" | "error" | "onTypedChange" | "inputRef"
>) {
  const rememberId = useId();
  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => onTypedChange(event.target.value !== ""),
    [onTypedChange],
  );

  return (
    <div className="flex flex-col gap-8">
      <TextInput
        ref={inputRef}
        onChange={handleChange}
        type="password"
        label={API_KEY_LABEL}
        autoComplete="off"
        spellCheck={false}
        hideClearButton
        status={error === null ? undefined : "error"}
        helperText={error ?? undefined}
        data-1p-ignore="true"
        data-lpignore="true"
        data-bwignore="true"
        data-form-type="other"
      />
      <div className="flex flex-wrap items-center gap-8">
        <Checkbox id={rememberId} checked={remember} onCheckedChange={onRememberChange} />
        <label htmlFor={rememberId} className="body-3 text-base">
          {REMEMBER_KEY_LABEL}
        </label>
      </div>
    </div>
  );
}

function StoredKey({
  snapshot,
  scope,
  onClearKey,
}: Pick<ApiKeyFieldProps, "snapshot" | "scope" | "onClearKey">) {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <span className="body-3 text-muted">{API_KEY_LABEL}</span>
      <span className="body-3 font-mono text-base">{snapshot.masked}</span>
      <span className="body-3 text-muted">{scope}</span>
      <Button appearance="gray" size="sm" className="ms-auto" onClick={onClearKey}>
        Clear key
      </Button>
    </div>
  );
}

export function ApiKeyField(props: ApiKeyFieldProps) {
  return (
    <section aria-label="API key" className="flex flex-col gap-8">
      <Banner
        appearance="error"
        className="[&_.line-clamp-5]:line-clamp-none"
        title={KEY_WARNING_TITLE}
        description={KEY_WARNING_TEXT}
      />
      {props.snapshot.hasKey ? <StoredKey {...props} /> : <KeyInput {...props} />}
    </section>
  );
}
