import React from "react";

export function ScreenFadeIn({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="size-full motion-safe:[animation:fade-in_150ms_ease-out]">{children}</div>;
}
