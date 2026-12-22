import {
  closeDialog,
  openDialog,
  selectIsDialogOpen,
  type DialogId,
} from "~/renderer/reducers/dialogs";
import type { State } from "~/renderer/reducers";

const DIALOG_ID: DialogId = "TERMS_OF_USE_UPDATE";

export const openTermsOfUseUpdateDialog = () => openDialog(DIALOG_ID);
export const closeTermsOfUseUpdateDialog = () => closeDialog(DIALOG_ID);
export const selectIsTermsOfUseUpdateDialogOpen = (state: Pick<State, "dialogs">) =>
  selectIsDialogOpen(state, DIALOG_ID);
