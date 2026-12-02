import React, {
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useId,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type Ref,
} from "react";

type SegmentedControlContextValue = {
  selectedValue: string;
  onSelectedChange: (value: string) => void;
};

const SegmentedControlContext = createContext<SegmentedControlContextValue>({
  selectedValue: "",
  onSelectedChange: () => undefined,
});

const passthrough = jest.requireActual<Record<PropertyKey, unknown>>(
  "@support/jest/shared/mocks/passthrough-web",
);

function SegmentedControl({
  selectedValue,
  onSelectedChange,
  children,
  "aria-label": ariaLabel,
}: SegmentedControlContextValue & { children: ReactNode; "aria-label"?: string }) {
  return (
    <SegmentedControlContext.Provider value={{ selectedValue, onSelectedChange }}>
      <div role="radiogroup" aria-label={ariaLabel}>
        {children}
      </div>
    </SegmentedControlContext.Provider>
  );
}

function SegmentedControlButton({
  value,
  children,
  trailingContent,
}: {
  value: string;
  children: ReactNode;
  trailingContent?: ReactNode;
}) {
  const { selectedValue, onSelectedChange } = useContext(SegmentedControlContext);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selectedValue === value}
      onClick={() => onSelectedChange(value)}
    >
      {children}
      {trailingContent}
    </button>
  );
}

function Button({
  asChild,
  appearance: _appearance,
  size: _size,
  icon: _icon,
  loading: _loading,
  isFull: _isFull,
  children,
  ...props
}: ComponentPropsWithoutRef<"button"> & {
  asChild?: boolean;
  appearance?: string;
  size?: string;
  icon?: unknown;
  loading?: boolean;
  isFull?: boolean;
}) {
  if (asChild && isValidElement<{ className?: string }>(children)) {
    return cloneElement(children, { className: props.className });
  }
  return (
    <button type="button" {...props}>
      {children}
    </button>
  );
}

function Checkbox({
  checked,
  onCheckedChange,
  ...props
}: Omit<ComponentPropsWithoutRef<"input">, "checked"> & {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}) {
  return (
    <input
      type="checkbox"
      checked={checked ?? false}
      onChange={event => onCheckedChange?.(event.target.checked)}
      {...props}
    />
  );
}

function Switch({
  selected,
  onChange,
  size: _size,
  ...props
}: Omit<ComponentPropsWithoutRef<"input">, "onChange" | "size"> & {
  selected?: boolean;
  onChange?: (selected: boolean) => void;
  size?: string;
}) {
  return (
    <input
      type="checkbox"
      role="switch"
      checked={selected ?? false}
      onChange={event => onChange?.(event.target.checked)}
      {...props}
    />
  );
}

function TextInput({
  ref,
  id,
  label,
  helperText,
  status,
  defaultValue,
  hideClearButton: _hideClearButton,
  onChange,
  ...props
}: Omit<ComponentPropsWithoutRef<"input">, "defaultValue"> & {
  ref?: Ref<HTMLInputElement>;
  label?: string;
  helperText?: string;
  status?: "error" | "success";
  defaultValue?: string;
  hideClearButton?: boolean;
}) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const [value, setValue] = useState(defaultValue ?? "");
  return (
    <div>
      <label htmlFor={inputId}>{label}</label>
      <input
        ref={ref}
        id={inputId}
        value={value}
        onChange={event => {
          setValue(event.target.value);
          onChange?.(event);
        }}
        aria-invalid={status === "error" ? true : undefined}
        aria-describedby={helperText === undefined ? undefined : helperId}
        {...props}
      />
      {helperText === undefined ? null : <span id={helperId}>{helperText}</span>}
    </div>
  );
}

function Spinner() {
  return <svg aria-hidden="true" />;
}

function ThemeProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

function useTheme() {
  return { colorScheme: "light" };
}

const overrides: Record<PropertyKey, unknown> = {
  Button,
  Checkbox,
  SegmentedControl,
  SegmentedControlButton,
  Spinner,
  Switch,
  TextInput,
  ThemeProvider,
  useTheme,
};

export const lumenMock = new Proxy(passthrough, {
  get(target, property) {
    return property in overrides ? overrides[property] : target[property];
  },
});

export const lumenSymbolsMock = passthrough;
