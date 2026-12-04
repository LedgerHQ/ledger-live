import React from "react";

const DialogTitleIdContext = React.createContext<string | undefined>(undefined);

export function DialogTitleIdProvider({
  id,
  children,
}: Readonly<{
  id: string;
  children: React.ReactNode;
}>) {
  return <DialogTitleIdContext.Provider value={id}>{children}</DialogTitleIdContext.Provider>;
}

export function useDialogTitleId() {
  return React.useContext(DialogTitleIdContext);
}
