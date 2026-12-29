import React, { Component, type ReactNode } from "react";

type State = { hasError: boolean };

export class HideOnRenderError extends Component<Readonly<{ children: ReactNode }>, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}
