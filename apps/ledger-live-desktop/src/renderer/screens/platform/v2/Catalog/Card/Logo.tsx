import React, { useState, useCallback } from "react";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { cn } from "LLD/utils/cn";

export function Logo({
  icon,
  name,
  size,
}: Pick<LiveAppManifest, "icon" | "name"> & { size: Size; disabled: boolean }) {
  const [isLoaded, setIsLoaded] = useState(false);

  const onLoad = useCallback(() => {
    setIsLoaded(true);
  }, []);

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden",
        size === "small" ? "size-32 min-w-32 rounded-xs" : "size-40 min-w-40 rounded-sm",
        !isLoaded && "bg-muted",
      )}
      data-testid="live-icon-container"
    >
      {!isLoaded && <span className="body-2 text-base">{name[0].toUpperCase()}</span>}

      {icon && (
        <img src={icon} onLoad={onLoad} className={cn("size-full", !isLoaded && "hidden")} alt="" />
      )}
    </div>
  );
}

type Size = "medium" | "small";
