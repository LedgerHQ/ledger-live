import React from "react";
import useTopBarViewModel from "./hooks/useTopBarViewModel";
import TopBarView from "./TopBarView";

const TopBar = () => {
  const viewModel = useTopBarViewModel();
  return <TopBarView {...viewModel} />;
};

export default TopBar;
