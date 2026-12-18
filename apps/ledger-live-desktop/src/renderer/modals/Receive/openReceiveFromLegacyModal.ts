import { routeReceive } from "LLD/features/Receive/openReceiveFlow";
import { openModal } from "~/renderer/actions/modals";
import type { ThunkResult } from "~/renderer/actions/types";
import type { ModalData } from "~/renderer/modals/types";
import { receiveEntryFromModal, type ReceiveEntryInput } from "./entry";

export function openReceiveFromLegacyModal(data: ReceiveEntryInput = {}) {
  const { currencyIds, sourcePage, shouldUseReceiveOptions, receiveTokenMode } = data;
  return routeReceive(
    { currencyIds, sourcePage, shouldUseReceiveOptions, receiveTokenMode },
    receiveEntryFromModal(data),
  );
}

/** `openModal` for openers given any modal name: `MODAL_RECEIVE` goes through Receive routing. */
export const openModalWithReceiveFlow =
  <Name extends keyof ModalData>(name: Name, data: ModalData[Name]): ThunkResult =>
  dispatch => {
    if (name === "MODAL_RECEIVE") {
      void dispatch(
        openReceiveFromLegacyModal((data ?? undefined) as ReceiveEntryInput | undefined),
      );
      return;
    }
    dispatch(openModal(name, data));
  };
