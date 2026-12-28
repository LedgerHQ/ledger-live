import React, { useEffect, useCallback, useRef, useState } from "react";
import { useSelector } from "LLD/hooks/redux";
import styled from "styled-components";
import { color } from "styled-system";
import { Transition, TransitionStatus } from "react-transition-group";
import { createFocusTrap, FocusTrap } from "focus-trap";
import { createPortal } from "react-dom";
import { modalsStateSelector } from "~/renderer/reducers/modals";
import { selectIsAnyDialogOpen } from "~/renderer/reducers/dialogs";
import { useDeviceBlocked } from "./DeviceAction/DeviceBlocker";
import { useExecutorDialogOpen } from "./DeviceAction/ExecutorDialogOpen";
import SideDrawerHeader from "./SideDrawerHeader";

const DURATION = 250;
const transitionBackdropStyles = {
  entering: {},
  entered: {
    opacity: 1,
  },
  exiting: {
    pointerEvents: "none",
  },
  exited: {},
};
const DrawerBackdrop = styled.div.attrs<{ state: TransitionStatus }>(({ state }) => ({
  style: {
    ...transitionBackdropStyles[state as keyof typeof transitionBackdropStyles],
  },
}))<{ state: TransitionStatus }>`
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  right: 0;
  background-color: rgba(0, 0, 0, 0.65);
  will-change: opacity;
  opacity: 0;
  transition: opacity ${DURATION}ms ease-out;
`;
const transitionStyles = {
  entering: {},
  entered: {
    transform: "translateX(0)",
  },
  exiting: {},
  exited: {},
};
const DrawerContent = styled.div.attrs<{ state: TransitionStatus }>(({ state }) => ({
  style: {
    ...transitionStyles[state as keyof typeof transitionStyles],
  },
  bg: "background.card",
}))<{ direction: "left" | "right" }>`
  position: absolute;
  top: 0;
  left: ${p => (p.direction === "right" ? 0 : "unset")};
  right: ${p => (p.direction === "left" ? 0 : "unset")};
  bottom: 0;
  z-index: 1;
  box-sizing: border-box;
  width: 80%;
  ${color};
  transform: translateX(
    ${p => (p.direction === "right" ? -100 : p.direction === "left" ? 100 : 0)}%
  );
  transition: transform ${DURATION}ms ease-out;
  max-width: 500px;
  flex: 1;
  display: flex;
  flex-direction: column;
  will-change: transform;
  overflow: hidden;
  -webkit-app-region: no-drag;
`;
const transitionContainerStyles = {
  entering: {},
  entered: {},
  exiting: {
    pointerEvents: "none",
  },
  exited: {
    pointerEvents: "none",
    visibility: "hidden",
  },
};
const concealedStyle: React.CSSProperties = {
  opacity: 0,
  pointerEvents: "none",
  transition: "none",
};
const DrawerContainer = styled.div.attrs<{ state: TransitionStatus; $concealed: boolean }>(
  ({ state, $concealed }) => ({
    inert: $concealed,
    style: {
      ...(transitionContainerStyles[
        state as keyof typeof transitionContainerStyles
      ] as React.CSSProperties),
      ...($concealed ? concealedStyle : {}),
    },
  }),
)<{ $concealed: boolean }>`
  transition: opacity ${DURATION}ms ease-out;
  color: ${p => p.theme.colors.neutral.c90};
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  right: 0;
  overflow: hidden;
  -webkit-app-region: no-drag;
  z-index: 50;
`;
export type DrawerProps = {
  children?: React.ReactNode;
  isOpen?: boolean;
  onRequestClose?: (a: React.MouseEvent | KeyboardEvent) => void;
  onRequestBack?: (a: React.MouseEvent | KeyboardEvent) => void;
  direction?: "right" | "left";
  paper?: boolean;
  title?: string;
  preventBackdropClick?: boolean;
  forceDisableFocusTrap?: boolean;
  shouldRestoreFocusOnClose?: boolean;
  hideWhileExecutorDialogOpen?: boolean;
  style?: React.CSSProperties;
  withPaddingTop?: boolean;
  closeButtonComponent?: React.ComponentType<{
    onRequestClose: (mouseEvent: React.MouseEvent<Element, MouseEvent>) => void;
  }>;
};

export function SideDrawer({
  children,
  isOpen = false,
  onRequestClose,
  onRequestBack,
  direction = "right",
  title,
  preventBackdropClick = false,
  forceDisableFocusTrap = false,
  shouldRestoreFocusOnClose = true,
  hideWhileExecutorDialogOpen = false,
  closeButtonComponent,
  ...props
}: DrawerProps) {
  const domNode = document.getElementById("modals");
  const deviceBlocked = useDeviceBlocked();
  const executorDialogOpen = useExecutorDialogOpen();
  const concealedNow = hideWhileExecutorDialogOpen && executorDialogOpen;
  const [concealedWhileOpen, setConcealedWhileOpen] = useState(concealedNow);
  if (isOpen && concealedWhileOpen !== concealedNow) setConcealedWhileOpen(concealedNow);
  // Closing resets the drawer's options, so the exit keeps what was last on screen.
  const concealed = isOpen ? concealedNow : concealedWhileOpen;

  const onKeyPress = useCallback(
    (e: React.MouseEvent | KeyboardEvent) => {
      if (
        isOpen &&
        !preventBackdropClick &&
        (e as KeyboardEvent).key === "Escape" &&
        onRequestClose &&
        !deviceBlocked &&
        !executorDialogOpen &&
        !(e as KeyboardEvent).defaultPrevented
      ) {
        e.preventDefault();
        onRequestClose(e);
      }
    },
    [isOpen, preventBackdropClick, onRequestClose, deviceBlocked, executorDialogOpen],
  );
  useEffect(() => {
    window.addEventListener("keydown", onKeyPress, false);
    return () => {
      window.removeEventListener("keydown", onKeyPress, false);
    };
  }, [onKeyPress]);
  const nodeRef = useRef<HTMLDivElement>(null);
  const focusTrap = useRef<FocusTrap | null>(null);
  const shouldRestoreFocusOnCloseRef = useRef(shouldRestoreFocusOnClose);
  shouldRestoreFocusOnCloseRef.current = shouldRestoreFocusOnClose;
  const modalsState = useSelector(modalsStateSelector);
  const isAnyDialogOpen = useSelector(selectIsAnyDialogOpen);
  const shouldDisableFocusTrap =
    isAnyDialogOpen ||
    executorDialogOpen ||
    Object.values(modalsState).some(state => state?.isOpened);
  const deactivateFocusTrap = useCallback(() => {
    focusTrap.current?.deactivate({ returnFocus: shouldRestoreFocusOnCloseRef.current });
    focusTrap.current = null;
  }, []);

  useEffect(() => {
    if (forceDisableFocusTrap) {
      return;
    }
    if (isOpen && nodeRef.current && !shouldDisableFocusTrap) {
      focusTrap.current = createFocusTrap(nodeRef.current, {
        fallbackFocus: nodeRef.current,
        escapeDeactivates: false,
        clickOutsideDeactivates: false,
        preventScroll: true,
        returnFocusOnDeactivate: shouldRestoreFocusOnCloseRef.current,
      });
      focusTrap.current?.activate();
    } else if (shouldDisableFocusTrap) {
      deactivateFocusTrap();
    }
    return () => {
      deactivateFocusTrap();
    };
  }, [isOpen, shouldDisableFocusTrap, forceDisableFocusTrap, deactivateFocusTrap]);
  return domNode
    ? createPortal(
        <Transition
          in={isOpen}
          timeout={{
            appear: 0,
            enter: DURATION,
            exit: DURATION * 3, // leaves extra time for the animation to end before unmount
          }}
          unmountOnExit
          nodeRef={nodeRef}
        >
          {state => (
            <DrawerContainer
              ref={nodeRef}
              state={state}
              $concealed={concealed}
              tabIndex={-1}
              data-testid="side-drawer-container"
            >
              <DrawerContent
                {...props}
                state={state}
                direction={direction}
                data-testid="drawer-content"
              >
                <SideDrawerHeader
                  onRequestClose={onRequestClose}
                  onRequestBack={onRequestBack}
                  title={title}
                  closeButtonComponent={closeButtonComponent}
                />
                {children}
              </DrawerContent>
              <DrawerBackdrop
                state={state}
                onClick={preventBackdropClick || deviceBlocked ? undefined : onRequestClose}
                data-testid="drawer-overlay"
              />
            </DrawerContainer>
          )}
        </Transition>,
        domNode,
      )
    : null;
}
