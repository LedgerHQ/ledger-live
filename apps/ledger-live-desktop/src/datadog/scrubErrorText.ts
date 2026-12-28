import { scrubAccountIdentifiers } from "@features/platform-observability-redaction";

type ErrorText = {
  message?: string;
  stack?: string;
  handling_stack?: string;
};
export type ReportedError = ErrorText & { causes?: ErrorText[] };

const TEXT_FIELDS = ["message", "stack", "handling_stack"] as const;

function scrubTextFields(error: ErrorText): void {
  for (const field of TEXT_FIELDS) {
    const text = error[field];
    if (text) error[field] = scrubAccountIdentifiers(text);
  }
}

export function scrubErrorText(error: ReportedError): void {
  scrubTextFields(error);
  error.causes?.forEach(scrubTextFields);
}

export function causesHoldAccountIdentifiers({ causes = [] }: ReportedError): boolean {
  return causes.some(cause =>
    TEXT_FIELDS.some(field => {
      const text = cause[field];
      return !!text && scrubAccountIdentifiers(text) !== text;
    }),
  );
}
