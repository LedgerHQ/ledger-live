import React from "react";

import preBlurredStrip from "./preBlurredStrip.webp";

const isPlaywrightRun = () => {
  const value = process.env.PLAYWRIGHT_RUN;
  return !!value && value !== "0" && value !== "false";
};

export const LoadingOverlay = ({ theme }: { theme: "light" | "dark" }) => {
  const backgroundColor = theme === "light" ? "rgba(255, 255, 255, 1)" : "rgba(28, 29, 31, 1)";

  return (
    <div className="absolute bottom-0 start-0 -z-10 size-full">
      <div
        className="absolute z-1 size-full"
        style={{
          backgroundImage: `linear-gradient(180deg, ${backgroundColor}, 80%, rgba(0,0,0,0))`,
        }}
      />

      <div className="absolute inset-0 overflow-hidden [container-type:size]">
        <div className="absolute end-0 bottom-0 aspect-[5/4] w-[max(100cqw,125cqh)]">
          <img
            src={preBlurredStrip}
            alt=""
            className="absolute top-0 start-0 h-[312.25%] w-full max-w-none animate-loading-overlay-rise motion-reduce:animate-none"
            style={{ animationPlayState: isPlaywrightRun() ? "paused" : "running" }}
          />
        </div>
      </div>
    </div>
  );
};
