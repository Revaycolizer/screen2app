// Icon names are free text in a design; Android.Icon throws on a name it does not know.
// The guard keeps the rest of the screen alive and leaves an empty box of the icon's size.
import { Component, type ReactNode } from "react";

type Props = { size: number; children: ReactNode };

export class IconGuard extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const { size, children } = this.props;
    return this.state.failed ? <span style={{ width: size, height: size, flex: "0 0 auto" }} /> : children;
  }
}
