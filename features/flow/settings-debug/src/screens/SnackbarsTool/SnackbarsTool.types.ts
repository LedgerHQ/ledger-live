export type SnackbarsToolToast = Readonly<{ id: string; title: string }>;

export type SnackbarsToolProps = Readonly<{
  /** Shows a toast. Two toasts with the same id replace each other. */
  pushToast: (toast: SnackbarsToolToast) => void;
}>;
