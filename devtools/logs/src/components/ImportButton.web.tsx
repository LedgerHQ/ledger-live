import { useRef } from "react";
import { Button, type ButtonProps } from "@ledgerhq/lumen-ui-react";

type ImportButtonProps = Readonly<{
  label: string;
  appearance?: ButtonProps["appearance"];
  onImport: (file: File | undefined) => void;
}>;

export function ImportButton({ label, appearance = "accent", onImport }: ImportButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button size="sm" appearance={appearance} onClick={() => input.current?.click()}>
        {label}
      </Button>
      <input
        ref={input}
        type="file"
        accept=".json,.txt"
        aria-label={label}
        className="hidden"
        onChange={event => {
          onImport(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </>
  );
}
