import { Component, type ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

// Last-resort boundary: a lazy-chunk 404 after a deploy (stale service
// worker) or any render throw must show a recovery screen, not a blank
// white page with no way out.
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Owezy render error', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="min-h-screen flex items-center justify-center px-5">
        <div className="max-w-md bg-[var(--color-surface)] border border-[var(--color-border)] rounded-3xl p-6 text-center">
          <AlertCircle size={32} className="text-[var(--color-error)] mx-auto mb-3" />
          <h1 className="text-xl font-bold mb-2">Something went wrong</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mb-4">
            The app hit an unexpected error. Your data is saved — reload to continue.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full min-h-12 rounded-xl bg-[var(--color-action-primary)] text-white font-semibold"
          >
            Reload Owezy
          </button>
        </div>
      </main>
    );
  }
}
