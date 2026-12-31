import type { AvatarPickerViewProps } from "../../AvatarPickerView.types";

export type CatalogueStatusProps = Pick<
  AvatarPickerViewProps,
  "status" | "loadingLabel" | "errorLabel" | "retryLabel" | "onRetry"
>;
