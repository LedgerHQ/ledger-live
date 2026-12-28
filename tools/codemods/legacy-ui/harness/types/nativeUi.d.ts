import type { ComponentType, ReactNode } from "react";

type LooseProps = Readonly<Record<string, unknown>> & { readonly children?: ReactNode };

export declare const Flex: ComponentType<LooseProps>;
export declare const ScrollContainer: ComponentType<LooseProps>;
