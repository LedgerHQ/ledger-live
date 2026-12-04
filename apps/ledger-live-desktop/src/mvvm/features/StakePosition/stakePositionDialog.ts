import { openDialog, closeDialog, type DialogId } from "~/renderer/reducers/dialogs";

const DIALOG_ID: DialogId = "STAKE_POSITION";

export const openStakePositionDialog = () => openDialog(DIALOG_ID);
export const closeStakePositionDialog = () => closeDialog(DIALOG_ID);
