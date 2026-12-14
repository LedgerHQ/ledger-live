/*
  This file is bundled in to the preload bundle. It get loaded and executed before the renderer bundle.
  The renderer is context-isolated: only what goes through `expose` is visible to it.

  /!\ Everything done in this file must be safe, it can not afford to crash. /!\
*/

import { ipcRenderer } from "electron";
import { installBridge } from "./bridge";
import { expose } from "./bridge/expose";
import { CHANNELS } from "~/bridge/contract";

// Must be first: the renderer reads bootstrap values at module-evaluation time.
const bootstrap = installBridge();

// When dashboard is ready, fade out the splash screen
const appLoaded = () => {
  const rendererNode = document.getElementById("react-root");
  const loaderContainer = document.getElementById("loader-container");

  if (rendererNode && loaderContainer) {
    // Make renderer visible immediately
    rendererNode.style.visibility = "visible";

    // Fade out the loader
    loaderContainer.classList.add("fade-out");
    setTimeout(() => {
      loaderContainer.remove();
    }, 500); // Wait for fade-out animation to complete
  }
};
const reloadRenderer = () => ipcRenderer.invoke(CHANNELS.reloadRenderer);

// Not `window.api = …`: that would land in the preload's own world.
expose("api", {
  appDirname: bootstrap.appDirname,
  appLoaded,
  reloadRenderer,
});

window.addEventListener("DOMContentLoaded", () => {
  // Send ready-to-show immediately
  setTimeout(() => {
    ipcRenderer.send(CHANNELS.readyToShow, {});
  }, 200);
});
