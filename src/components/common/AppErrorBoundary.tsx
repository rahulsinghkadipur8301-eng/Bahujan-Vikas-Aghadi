import React from 'react';
import { RefreshCw } from 'lucide-react';

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[BVA Portal] Unhandled UI error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#FAF9F5] text-[#0A1B42] flex items-center justify-center p-5">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#DCE3EE] shadow-md p-6 text-center space-y-4">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#073997] font-display">
              Bahujan Vikas Aaghadi
            </p>
            <h1 className="text-xl font-black text-[#0A1B42] font-marathi">
              We hit a temporary display hiccup
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              Please reload the page to continue. Your saved records and membership details remain safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#073997] hover:bg-[#0A1B42] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Reload Page</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
