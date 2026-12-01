import type { CryptoAssetsListToolProps } from "../types";
import { OptionsSection } from "../components/OptionsSection/OptionsSection";
import { TokensSection } from "../components/TokensSection/TokensSection";
import { useCryptoAssetsListViewModel } from "./useCryptoAssetsListViewModel";

export default function CryptoAssetsList(props: CryptoAssetsListToolProps) {
  const { options, list } = useCryptoAssetsListViewModel(props);

  return (
    <div className="flex flex-col">
      <OptionsSection
        options={options}
        isReadDisabled={list.isLoading}
        onRead={list.read}
        readLabel={list.readLabel}
      />
      <TokensSection list={list} />
    </div>
  );
}
