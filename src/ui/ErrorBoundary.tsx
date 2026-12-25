import { Component, type ErrorInfo, type ReactNode } from "react";

export default class ErrorBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="broken">
        <h1>Có gì đó bị hỏng</h1>
        <p>Tin nhắn vẫn còn trên máy.</p>
        <button
          className="main"
          onClick={() => {
            location.reload();
          }}
        >
          Mở lại
        </button>
      </main>
    );
  }
}
