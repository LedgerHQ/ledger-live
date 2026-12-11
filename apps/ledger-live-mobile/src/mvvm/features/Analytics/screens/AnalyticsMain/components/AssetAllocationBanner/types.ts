export type AssetAllocationBannerViewModelResult = Readonly<{
  title: string;
  isAllocationOpen: boolean;
  openAllocation: () => void;
  closeAllocation: () => void;
}>;
