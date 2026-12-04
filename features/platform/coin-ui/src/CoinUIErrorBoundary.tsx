import { Component, useCallback, type ReactNode } from "react";
import { useDispatch } from "react-redux";
import { forgetFailedCoinUI } from "./internals";

type FailureBoundaryProps = { readonly children: ReactNode; readonly onFailure: () => void };

class FailureBoundary extends Component<FailureBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.warn("coin UI slot failed to render", error);
    this.props.onFailure();
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Renders nothing when a coin UI slot or its lazy chunk fails; a remount loads the failed families again. */
export function CoinUIErrorBoundary({ children }: { readonly children: ReactNode }) {
  const dispatch = useDispatch();
  const forgetFailed = useCallback(() => {
    dispatch(forgetFailedCoinUI());
  }, [dispatch]);
  return <FailureBoundary onFailure={forgetFailed}>{children}</FailureBoundary>;
}
