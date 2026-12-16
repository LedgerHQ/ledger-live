import React from "react";
import useCreateLocalManifestViewModel from "./useCreateLocalManifestViewModel";
import CreateLocalManifestView from "./CreateLocalManifestView";
import type { CreateLocalManifestProps } from "./types";

const CreateLocalManifest = (props: CreateLocalManifestProps) => (
  <CreateLocalManifestView {...useCreateLocalManifestViewModel(props)} />
);

export default CreateLocalManifest;
