import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { State } from "~/reducers/types";

export type CurrencyRegionRestrictedDrawerStatus = "checking" | "restricted";

export type CurrencyRegionRestrictedDrawerState = {
  isOpen: boolean;
  status: CurrencyRegionRestrictedDrawerStatus;
  currencyId: string | null;
  currencyName: string | null;
};

export type CurrencyRegionRestrictedDrawerPayload = {
  currencyId?: string;
  currencyName: string;
};

export const INITIAL_STATE: CurrencyRegionRestrictedDrawerState = {
  isOpen: false,
  status: "restricted",
  currencyId: null,
  currencyName: null,
};

export const selectIsCurrencyRegionRestrictedDrawerOpen = (state: State) =>
  state.currencyRegionRestrictedDrawer.isOpen;
export const selectCurrencyRegionRestrictedDrawerStatus = (state: State) =>
  state.currencyRegionRestrictedDrawer.status;
export const selectCurrencyRegionRestrictedDrawerCurrencyId = (state: State) =>
  state.currencyRegionRestrictedDrawer.currencyId;
export const selectCurrencyRegionRestrictedDrawerCurrencyName = (state: State) =>
  state.currencyRegionRestrictedDrawer.currencyName;

const currencyRegionRestrictedDrawerSlice = createSlice({
  name: "currencyRegionRestrictedDrawer",
  initialState: INITIAL_STATE,
  reducers: {
    openCurrencyRegionRestrictedDrawer: (
      state,
      action: PayloadAction<CurrencyRegionRestrictedDrawerPayload>,
    ) => {
      state.isOpen = true;
      state.status = "restricted";
      state.currencyId = action.payload.currencyId ?? null;
      state.currencyName = action.payload.currencyName;
    },
    showCurrencyRegionCheck: (
      state,
      action: PayloadAction<CurrencyRegionRestrictedDrawerPayload>,
    ) => {
      state.isOpen = true;
      state.status = "checking";
      state.currencyId = action.payload.currencyId ?? null;
      state.currencyName = action.payload.currencyName;
    },
    closeCurrencyRegionRestrictedDrawer: () => INITIAL_STATE,
  },
});

export const {
  openCurrencyRegionRestrictedDrawer,
  showCurrencyRegionCheck,
  closeCurrencyRegionRestrictedDrawer,
} = currencyRegionRestrictedDrawerSlice.actions;

export default currencyRegionRestrictedDrawerSlice.reducer;
